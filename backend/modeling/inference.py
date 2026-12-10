import math
import pickle
from pathlib import Path

from .features import FEATURE_NAMES


def load_model(path: str | Path):
    """Load a trusted local Orange .pkcls and return a batch predictor."""
    import Orange

    try:
        with Path(path).open("rb") as stream:
            model = pickle.load(stream)
        if not isinstance(model, Orange.base.Model):
            raise ValueError("Expected an Orange classification model")
        original_domain = getattr(model, "original_domain", None)
        domain = model.domain if original_domain is None else original_domain
        names = tuple(attr.name for attr in domain.attributes)
        if set(names) != set(FEATURE_NAMES) or not all(attr.is_continuous for attr in domain.attributes):
            raise ValueError("Unexpected pre-attempt feature columns")
        label = model.domain.class_var
        if label is None or not label.is_discrete or set(label.values) != {"0", "1"}:
            raise ValueError("Expected Orange target values '0' and '1'")
        positive = label.values.index("1")
        features = Orange.data.Domain(domain.attributes)
    except (OSError, ValueError, TypeError, AttributeError, ImportError, EOFError, pickle.UnpicklingError) as exc:
        raise ValueError(f"Cannot load Orange model {path}: {exc}") from exc

    def predict(rows):
        if not rows:
            return []
        table = Orange.data.Table.from_list(features, [[row[name] for name in names] for row in rows])
        probabilities = [float(row[positive]) for row in model(table, model.Probs)]
        if len(probabilities) != len(rows) or any(not math.isfinite(p) or not 0 <= p <= 1 for p in probabilities):
            raise ValueError("Orange returned invalid probabilities")
        return probabilities

    return predict
