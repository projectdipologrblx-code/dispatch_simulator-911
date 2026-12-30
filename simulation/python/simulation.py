"""Initial incident simulation utilities for Dispatch Simulator: 911.
These are gameplay approximations, not validated real-world response models."""
import random

SEVERITY = {
    "Low": {"intensity": (0.05, 0.20), "spread": (0.00, 0.03)},
    "Moderate": {"intensity": (0.15, 0.45), "spread": (0.02, 0.08)},
    "High": {"intensity": (0.40, 0.75), "spread": (0.05, 0.14)},
    "Critical": {"intensity": (0.70, 1.00), "spread": (0.10, 0.22)},
}

def generate_fire_conditions(severity, seed=None):
    rng = random.Random(seed)
    band = SEVERITY.get(severity, SEVERITY["Moderate"])
    return {
        "intensity": round(rng.uniform(*band["intensity"]), 3),
        "spread_rate": round(rng.uniform(*band["spread"]), 3),
        "smoke_level": round(rng.uniform(0.1, 1.0), 3),
        "wind_factor": round(rng.uniform(0.7, 1.3), 3),
    }

def advance_fire(state, suppression=0.0):
    """Advance a simple normalized fire-intensity state by one game tick."""
    intensity = max(0.0, min(1.0, state["intensity"] + state["spread_rate"] - suppression))
    return {**state, "intensity": round(intensity, 3)}
