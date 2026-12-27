from flask import Flask, jsonify, request
from flask_cors import CORS
import pandas as pd
import numpy as np
import joblib
import json
import os
import networkx as nx

from sklearn.preprocessing import StandardScaler
from sklearn.metrics.pairwise import cosine_similarity
from networkx.algorithms.community import greedy_modularity_communities

app = Flask(__name__)
CORS(app)

BASE = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(BASE, "..", "data", "Financial Distress.csv")
MODEL_DIR = os.path.join(BASE, "models")

df = pd.read_csv(DATA_PATH)
df.replace([np.inf, -np.inf], np.nan, inplace=True)

FEATURES = [f"x{i}" for i in range(1, 84)]

models = {
    "Logistic Regression": "logistic_regression.joblib",
    "KNN": "knn.joblib",
    "SVM": "svm.joblib",
    "Decision Tree": "decision_tree.joblib",
    "Random Forest": "random_forest.joblib"
}

loaded_models = {
    name: joblib.load(os.path.join(MODEL_DIR, filename))
    for name, filename in models.items()
}

with open(os.path.join(MODEL_DIR, "model_metrics.json")) as f:
    model_metrics = json.load(f)

latest = (
    df.sort_values("Time")
    .groupby("Company")
    .tail(1)
    .copy()
)

latest["Actual_Status"] = np.where(
    latest["Financial Distress"] <= -0.50,
    "Distressed",
    "Healthy"
)

def clean(data):
    return json.loads(
        json.dumps(data, default=lambda x:
            x.item() if isinstance(x, np.generic) else str(x))
    )

@app.route("/")
def home():
    return jsonify({
        "application": "Financial Distress Prediction System",
        "status": "ONLINE",
        "dataset": "Kaggle Financial Distress",
        "records": len(df),
        "companies": int(df["Company"].nunique()),
        "models": len(loaded_models)
    })

@app.route("/api/health")
def health():
    return jsonify({
        "status": "healthy",
        "dataset_loaded": True,
        "models_loaded": list(loaded_models.keys())
    })

@app.route("/api/dashboard")
def dashboard():
    return jsonify({
        "total_records": len(df),
        "total_companies": int(df["Company"].nunique()),
        "distressed_records": int((df["Financial Distress"] <= -0.50).sum()),
        "healthy_records": int((df["Financial Distress"] > -0.50).sum()),
        "latest_period": int(df["Time"].max()),
        "best_model": max(model_metrics, key=lambda x: x["f1_score"])["model"],
        "data_source": "Kaggle historical research dataset",
        "data_type": "Historical"
    })

@app.route("/api/models")
def get_models():
    return jsonify(model_metrics)

@app.route("/api/companies")
def companies():
    search = request.args.get("search", "").strip()

    records = latest.copy()

    if search:
        if not search.isdigit():
            return jsonify({
                "message": "This research dataset uses anonymous company IDs."
            }), 400
        records = records[records["Company"] == int(search)]

    output = []

    for _, row in records.iterrows():
        output.append({
            "company_id": int(row["Company"]),
            "period": int(row["Time"]),
            "financial_distress": float(row["Financial Distress"]),
            "actual_status": row["Actual_Status"]
        })

    return jsonify(output)

@app.route("/api/company/<int:company_id>")
def company_details(company_id):
    records = latest[latest["Company"] == company_id]

    if records.empty:
        return jsonify({"error": "Company ID not found"}), 404

    row = records.iloc[0]

    return jsonify({
        "company_id": company_id,
        "period": int(row["Time"]),
        "financial_distress": float(row["Financial Distress"]),
        "actual_status": row["Actual_Status"],
        "financial_features": {
            feature: clean(row[feature]) for feature in FEATURES
        }
    })

@app.route("/api/predict", methods=["POST"])
def predict():
    data = request.get_json(silent=True) or {}

    if "company_id" in data:
        records = latest[latest["Company"] == int(data["company_id"])]

        if records.empty:
            return jsonify({"error": "Company ID not found"}), 404

        input_data = records[FEATURES].copy()

    elif "features" in data:
        features = data["features"]

        missing = [f for f in FEATURES if f not in features]

        if missing:
            return jsonify({
                "error": "Missing financial features",
                "missing_features": missing
            }), 400

        try:
            input_data = pd.DataFrame(
                [{f: float(features[f]) for f in FEATURES}]
            )
        except (ValueError, TypeError):
            return jsonify({"error": "All features must be numeric"}), 400

    else:
        return jsonify({
            "error": "Provide company_id or all 83 financial features."
        }), 400

    predictions = {}

    for name, model in loaded_models.items():
        prediction = int(model.predict(input_data)[0])
        probability = float(model.predict_proba(input_data)[0][1])

        predictions[name] = {
            "prediction": "Distressed" if prediction == 1 else "Healthy",
            "risk_probability": round(probability * 100, 2)
        }

    return jsonify({
        "predictions": predictions,
        "recommended_model": "Random Forest",
        "dataset": "Historical Kaggle research data"
    })

@app.route("/api/network")
def network_analysis():
    data = latest.sort_values("Company").copy()

    X = data[FEATURES].copy()
    X = X.fillna(X.median()).fillna(0)

    scaled = StandardScaler().fit_transform(X)
    similarities = cosine_similarity(scaled)

    graph = nx.Graph()

    company_ids = data["Company"].astype(int).tolist()

    for company_id in company_ids:
        graph.add_node(company_id)

    threshold = 0.85

    for i in range(len(company_ids)):
        for j in range(i + 1, len(company_ids)):
            score = float(similarities[i, j])

            if score >= threshold:
                graph.add_edge(
                    company_ids[i],
                    company_ids[j],
                    weight=round(score, 4)
                )

    communities = list(greedy_modularity_communities(graph)) if graph.number_of_edges() else [
        {node} for node in graph.nodes()
    ]

    community_map = {}

    for index, group in enumerate(communities):
        for node in group:
            community_map[node] = index + 1

    nodes = []

    for _, row in data.iterrows():
        company_id = int(row["Company"])

        nodes.append({
            "id": company_id,
            "status": row["Actual_Status"],
            "community": community_map.get(company_id, 0),
            "degree": graph.degree(company_id)
        })

    edges = [
        {
            "source": int(a),
            "target": int(b),
            "similarity": attributes["weight"]
        }
        for a, b, attributes in graph.edges(data=True)
    ]

    return jsonify({
        "nodes": nodes,
        "edges": edges,
        "total_nodes": graph.number_of_nodes(),
        "total_edges": graph.number_of_edges(),
        "communities": len(communities),
        "similarity_threshold": threshold
    })

if __name__ == "__main__":
    print("FINANCIAL DISTRESS API STARTING...")
    print("Companies:", df["Company"].nunique())
    print("Models:", len(loaded_models))
    app.run(host="127.0.0.1", port=5000, debug=False)
