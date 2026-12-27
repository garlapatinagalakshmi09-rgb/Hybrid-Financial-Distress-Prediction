import os
import json
import warnings
import joblib
import numpy as np
import pandas as pd

from sklearn.model_selection import GroupShuffleSplit
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score,
    f1_score, roc_auc_score, confusion_matrix,
    classification_report
)
from sklearn.linear_model import LogisticRegression
from sklearn.neighbors import KNeighborsClassifier
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier

warnings.filterwarnings("ignore")

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(BASE, "data", "Financial Distress.csv")
MODEL_DIR = os.path.join(BASE, "backend", "models")

os.makedirs(MODEL_DIR, exist_ok=True)

print("\n========== FINANCIAL DISTRESS ML TRAINING ==========")

df = pd.read_csv(DATA)
df.replace([np.inf, -np.inf], np.nan, inplace=True)

target = (df["Financial Distress"] <= -0.50).astype(int)

feature_cols = [f"x{i}" for i in range(1, 84)]
X = df[feature_cols].copy()
y = target
groups = df["Company"]

categorical_features = ["x80"]
numeric_features = [c for c in feature_cols if c not in categorical_features]

print("Dataset:", df.shape)
print("Companies:", groups.nunique())
print("Healthy:", int((y == 0).sum()))
print("Distressed:", int((y == 1).sum()))

splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=0.30,
    random_state=42
)

train_idx, test_idx = next(splitter.split(X, y, groups))

X_train, X_test = X.iloc[train_idx], X.iloc[test_idx]
y_train, y_test = y.iloc[train_idx], y.iloc[test_idx]

print("\nTraining records:", len(X_train))
print("Testing records:", len(X_test))
print("Training companies:", groups.iloc[train_idx].nunique())
print("Testing companies:", groups.iloc[test_idx].nunique())

if y_train.nunique() < 2 or y_test.nunique() < 2:
    raise ValueError("Both classes must be present in training and testing data.")

preprocessor = ColumnTransformer(
    transformers=[
        (
            "numeric",
            Pipeline([
                ("imputer", SimpleImputer(strategy="median")),
                ("scaler", StandardScaler())
            ]),
            numeric_features
        ),
        (
            "categorical",
            Pipeline([
                ("imputer", SimpleImputer(strategy="most_frequent")),
                ("onehot", OneHotEncoder(handle_unknown="ignore"))
            ]),
            categorical_features
        )
    ]
)

models = {
    "Logistic Regression": LogisticRegression(
        max_iter=3000, class_weight="balanced"
    ),
    "KNN": KNeighborsClassifier(
        n_neighbors=7, weights="distance"
    ),
    "SVM": SVC(
        kernel="rbf", probability=True, class_weight="balanced",
        random_state=42
    ),
    "Decision Tree": DecisionTreeClassifier(
        max_depth=8, class_weight="balanced", random_state=42
    ),
    "Random Forest": RandomForestClassifier(
        n_estimators=200, max_depth=12,
        class_weight="balanced", random_state=42,
        n_jobs=-1
    )
}

results = []

for name, estimator in models.items():
    print(f"\n========== TRAINING {name} ==========")

    pipeline = Pipeline([
        ("preprocessing", preprocessor),
        ("model", estimator)
    ])

    pipeline.fit(X_train, y_train)

    predictions = pipeline.predict(X_test)
    probabilities = pipeline.predict_proba(X_test)[:, 1]

    metrics = {
        "model": name,
        "accuracy": round(float(accuracy_score(y_test, predictions)), 4),
        "precision": round(float(precision_score(y_test, predictions, zero_division=0)), 4),
        "recall": round(float(recall_score(y_test, predictions, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_test, predictions, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_test, probabilities)), 4)
    }

    results.append(metrics)

    filename = name.lower().replace(" ", "_") + ".joblib"
    joblib.dump(pipeline, os.path.join(MODEL_DIR, filename))

    print(json.dumps(metrics, indent=2))
    print("Confusion matrix:")
    print(confusion_matrix(y_test, predictions))
    print(classification_report(
        y_test, predictions,
        target_names=["Healthy", "Distressed"],
        zero_division=0
    ))

results.sort(key=lambda item: item["f1_score"], reverse=True)

with open(os.path.join(MODEL_DIR, "model_metrics.json"), "w") as f:
    json.dump(results, f, indent=4)

with open(os.path.join(MODEL_DIR, "training_info.json"), "w") as f:
    json.dump({
        "dataset": "Kaggle Financial Distress",
        "records": len(df),
        "companies": int(groups.nunique()),
        "features": len(feature_cols),
        "distress_rule": "Financial Distress <= -0.50",
        "split": "70% train / 30% test by company groups",
        "training_records": len(X_train),
        "testing_records": len(X_test)
    }, f, indent=4)

print("\n========== FINAL MODEL COMPARISON ==========")
print(pd.DataFrame(results).to_string(index=False))

print("\nBest model by test F1-score:", results[0]["model"])
print("\nSaved models:", MODEL_DIR)
print("TRAINING COMPLETED SUCCESSFULLY")
