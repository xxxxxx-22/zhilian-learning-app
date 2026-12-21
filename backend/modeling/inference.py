import math
import pickle
from pathlib import Path

from .features import EXTENDED_FEATURE_NAMES, FEATURE_NAMES


ALLOWED_FEATURE_SETS = (set(FEATURE_NAMES), set(EXTENDED_FEATURE_NAMES))


def _validate_probs(probabilities, expected_len: int, label: str) -> list[float]:
    if len(probabilities) != expected_len or any(not math.isfinite(p) or not 0 <= p <= 1 for p in probabilities):
        raise ValueError(f"{label} returned invalid probabilities")
    return probabilities


def _attach_meta(predict, names: tuple[str, ...]):
    predict.feature_names = names
    predict.uses_confidence_features = set(names) == set(EXTENDED_FEATURE_NAMES)
    return predict


def load_model(path: str | Path):
    """Load a local Orange .pkcls or sklearn bundle .pkl and return a batch predictor."""
    target = Path(path)
    try:
        with target.open("rb") as stream:
            model = pickle.load(stream)
    except (OSError, ValueError, TypeError, AttributeError, ImportError, EOFError, pickle.UnpicklingError) as exc:
        raise ValueError(f"Cannot load model {path}: {exc}") from exc

    if isinstance(model, dict) and model.get("format") == "zhilian_sklearn_v1":
        names = tuple(model.get("feature_names") or ())
        pipeline = model.get("pipeline")
        if set(names) not in ALLOWED_FEATURE_SETS or pipeline is None or not hasattr(pipeline, "predict_proba"):
            raise ValueError(f"Invalid sklearn bundle in {path}")
        classes = list(getattr(pipeline, "classes_", ()))
        if 1 not in classes:
            raise ValueError(f"Expected binary classes containing 1 in {path}")
        pos_idx = classes.index(1)

        def predict_sklearn(rows):
            if not rows:
                return []
            matrix = [[float(row[name]) for name in names] for row in rows]
            probs = [float(vec[pos_idx]) for vec in pipeline.predict_proba(matrix)]
            return _validate_probs(probs, len(rows), "sklearn")

        return _attach_meta(predict_sklearn, names)

    import Orange

    try:
        if not isinstance(model, Orange.base.Model):
            raise ValueError("Expected an Orange classification model or zhilian_sklearn_v1 bundle")
        original_domain = getattr(model, "original_domain", None)
        domain = model.domain if original_domain is None else original_domain
        names = tuple(attr.name for attr in domain.attributes)
        if set(names) not in ALLOWED_FEATURE_SETS or not all(attr.is_continuous for attr in domain.attributes):
            raise ValueError("Unexpected pre-attempt feature columns")
        label = model.domain.class_var
        if label is None or not label.is_discrete or set(label.values) != {"0", "1"}:
            raise ValueError("Expected Orange target values '0' and '1'")
        positive = label.values.index("1")
        features = Orange.data.Domain(domain.attributes)
    except (ValueError, TypeError, AttributeError) as exc:
        raise ValueError(f"Cannot load Orange model {path}: {exc}") from exc

    def predict_orange(rows):
        if not rows:
            return []
        table = Orange.data.Table.from_list(features, [[row[name] for name in names] for row in rows])
        probabilities = [float(row[positive]) for row in model(table, model.Probs)]
        return _validate_probs(probabilities, len(rows), "Orange")

    return _attach_meta(predict_orange, names)
