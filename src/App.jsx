import React, { useEffect, useMemo, useState } from "react";

const API = "https://hybrid-financial-distress-predictio-self.vercel.app";

const navItems = [
  "Home", "Dashboard", "Company Directory",
  "Financial Analysis", "Risk Prediction",
  "Network Analysis", "Model Performance", "About Project"
];

function App() {
  const [active, setActive] = useState("Home");
  const [dashboard, setDashboard] = useState(null);
  const [models, setModels] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [network, setNetwork] = useState(null);
  const [search, setSearch] = useState("");
  const [selectedCompany, setSelectedCompany] = useState("");
  const [companyDetails, setCompanyDetails] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [featureValues, setFeatureValues] = useState({});
  const [predictionLoading, setPredictionLoading] = useState(false);
  const featureNames = Array.from({ length: 83 }, (_, i) => `x${i + 1}`);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [d, m, c, n] = await Promise.all([
        fetch(`${API}/api/dashboard`).then(r => {
          if (!r.ok) throw new Error("Dashboard API failed");
          return r.json();
        }),
        fetch(`${API}/api/models`).then(r => {
          if (!r.ok) throw new Error("Models API failed");
          return r.json();
        }),
        fetch(`${API}/api/companies`).then(r => {
          if (!r.ok) throw new Error("Companies API failed");
          return r.json();
        }),
        fetch(`${API}/api/network`).then(r => {
          if (!r.ok) throw new Error("Network API failed");
          return r.json();
        })
      ]);

      setDashboard(d);
      setModels(Array.isArray(m) ? m : m.models || []);
      setCompanies(Array.isArray(c) ? c : c.companies || []);
      setNetwork(n);

    } catch (e) {
      setError(e.message + ". Make sure Flask is running on port 5000.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredCompanies = useMemo(() => {
    return companies.filter(c =>
      String(c.company_id).includes(search.trim())
    );
  }, [companies, search]);

  async function openCompany(id) {
    setSelectedCompany(String(id));
    setCompanyDetails(null);
    setPrediction(null);
    setActive("Financial Analysis");

    try {
      const response = await fetch(`${API}/api/company/${id}`);
      if (!response.ok) throw new Error("Company details unavailable");
      setCompanyDetails(await response.json());
    } catch (e) {
      setError(e.message);
    }
  }

  async function runPrediction() {
    if (!selectedCompany) {
      setError("Select a company first.");
      return;
    }

    try {
      setPrediction(null);
      setError("");

      const response = await fetch(`${API}/api/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company_id: Number(selectedCompany) })
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Prediction failed");

      setPrediction(result);
    } catch (e) {
      setError(e.message);
    }
  }


  async function loadSampleFeatures() {
    if (!selectedCompany) {
      setError("Select a company ID before loading sample data.");
      return;
    }

    try {
      setError("");
      setPrediction(null);

      const response = await fetch(`${API}/api/company/${selectedCompany}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to load sample data");
      }

      setFeatureValues(result.financial_features || {});
    } catch (e) {
      setError(e.message);
    }
  }

  async function runFeaturePrediction() {
    const missing = featureNames.filter(
      name => featureValues[name] === undefined ||
              featureValues[name] === "" ||
              !Number.isFinite(Number(featureValues[name]))
    );

    if (missing.length) {
      setError(`Please enter valid numeric values for all 83 features. Missing: ${missing.join(", ")}`);
      return;
    }

    try {
      setError("");
      setPrediction(null);
      setPredictionLoading(true);

      const features = Object.fromEntries(
        featureNames.map(name => [name, Number(featureValues[name])])
      );

      const response = await fetch(`${API}/api/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ features })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Prediction failed");
      }

      setPrediction(result);
    } catch (e) {
      setError(e.message);
    } finally {
      setPredictionLoading(false);
    }
  }

  function navigate(page) {
    setActive(page);
    setError("");
  }

  const card = {
    background: "#fff",
    border: "1px solid #dce3eb",
    borderRadius: 5,
    padding: 20,
    boxShadow: "0 2px 7px rgba(20,40,60,.05)"
  };

  const heading = {
    color: "#173b60",
    borderBottom: "2px solid #c5d3e0",
    paddingBottom: 12,
    marginBottom: 20
  };

  const button = {
    background: "#174b78",
    color: "#fff",
    border: 0,
    padding: "10px 17px",
    borderRadius: 3,
    cursor: "pointer"
  };

  const table = {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: 14
  };

  const cell = {
    padding: "11px 10px",
    borderBottom: "1px solid #e2e7ed",
    textAlign: "left"
  };

  function renderHome() {
    return (
      <>
        <section className="hero container">
          <div className="hero-text">
            <div className="breadcrumb">Home / Financial Intelligence Portal</div>
            <p className="section-kicker">CORPORATE FINANCIAL RISK RESEARCH</p>
            <h2>Financial Distress Prediction<br />
              <span>& Early Warning System</span>
            </h2>
            <p className="hero-description">
              An academic decision-support platform combining financial
              indicators, company network analysis and machine learning
              to assess corporate financial distress.
            </p>
            <div className="hero-actions">
              <button className="primary-btn" onClick={() => navigate("Dashboard")}>
                View Dashboard
              </button>
              <button className="secondary-btn" onClick={() => navigate("About Project")}>
                About the Project
              </button>
            </div>
          </div>

          <aside className="hero-panel">
            <div className="panel-heading">PORTAL INFORMATION</div>
            <div className="info-row"><span>Project Domain</span><strong>Financial Analytics</strong></div>
            <div className="info-row"><span>Core Approach</span><strong>Hybrid Analysis</strong></div>
            <div className="info-row"><span>ML Algorithms</span><strong>5 Classifiers</strong></div>
            <div className="info-row"><span>Network Method</span><strong>Company Similarity</strong></div>
            <div className="info-foot">Academic research demonstration</div>
          </aside>
        </section>

        <section className="ticker">
          <div className="container ticker-inner">
            <span className="ticker-label">DATA STATUS</span>
            <div className="ticker-text">
              Kaggle historical research dataset · {dashboard?.total_records || 0} records ·
              {dashboard?.total_companies || 0} companies · Period {dashboard?.latest_period || "—"}
            </div>
          </div>
        </section>

        <section className="container content-grid" id="dashboard">
          <div className="main-column">
            <div className="section-title">
              <div>
                <span className="section-kicker">PORTAL OVERVIEW</span>
                <h2>Financial Analysis at a Glance</h2>
              </div>
              <span className="updated-label">Backend connected</span>
            </div>

            <div className="stats-grid">
              <Stat label="Companies Analysed" value={dashboard?.total_companies ?? "—"} note="Unique companies" />
              <Stat label="Healthy Records" value={dashboard?.healthy_records ?? "—"} note="Historical observations" />
              <Stat label="Distressed Records" value={dashboard?.distressed_records ?? "—"} note="Historical observations" />
              <Stat label="Total Records" value={dashboard?.total_records ?? "—"} note="Research dataset" />
            </div>

            <div style={{ ...card, marginTop: 25 }}>
              <h3 style={heading}>ONLINE SERVICES</h3>
              <div className="quick-grid">
                {[
                  ["01", "Company Directory", "Search company records", "Company Directory"],
                  ["02", "Financial Analysis", "Review financial indicators", "Financial Analysis"],
                  ["03", "Risk Prediction", "Run trained ML models", "Risk Prediction"],
                  ["04", "Network Analysis", "Explore company relationships", "Network Analysis"],
                  ["05", "Model Performance", "Compare five classifiers", "Model Performance"]
                ].map(([num, title, desc, page]) => (
                  <button className="quick-card" key={num} onClick={() => navigate(page)}>
                    <span className="quick-number">{num}</span>
                    <span className="quick-card-title">{title}</span>
                    <span className="quick-description">{desc}</span>
                    <span className="quick-arrow">Open service →</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <aside className="side-column">
            <div className="side-box">
              <div className="side-heading">DATA INFORMATION</div>
              <div className="notice-item"><p>Source: Kaggle historical research dataset.</p></div>
              <div className="notice-item"><p>422 anonymous company IDs.</p></div>
              <div className="notice-item"><p>14 historical time periods.</p></div>
              <div className="notice-item"><p>Data is not live Indian market information.</p></div>
            </div>
            <div className="side-box methodology">
              <div className="side-heading">PROJECT METHODOLOGY</div>
              <ol>
                <li>Financial data collection</li>
                <li>Financial feature preparation</li>
                <li>Company network construction</li>
                <li>Network analysis</li>
                <li>Machine learning prediction</li>
                <li>Performance evaluation</li>
              </ol>
            </div>
          </aside>
        </section>
      </>
    );
  }

  function renderDashboard() {
    return (
      <div style={card}>
        <h2 style={heading}>Financial Risk Dashboard</h2>
        <div className="stats-grid">
          <Stat label="Total Companies" value={dashboard?.total_companies ?? "—"} note="Unique company IDs" />
          <Stat label="Total Records" value={dashboard?.total_records ?? "—"} note="Dataset observations" />
          <Stat label="Healthy Records" value={dashboard?.healthy_records ?? "—"} note="Historical classification" />
          <Stat label="Distressed Records" value={dashboard?.distressed_records ?? "—"} note="Historical classification" />
        </div>
        <div style={{ marginTop: 25, lineHeight: 2 }}>
          <p><b>Dataset:</b> {dashboard?.data_source}</p>
          <p><b>Data type:</b> {dashboard?.data_type}</p>
          <p><b>Latest period:</b> {dashboard?.latest_period}</p>
          <p><b>Best model by F1-score:</b> {dashboard?.best_model}</p>
        </div>
      </div>
    );
  }

  function renderCompanies() {
    return (
      <div style={card}>
        <h2 style={heading}>Company Directory</h2>
        <p>Search the historical company records using anonymous company IDs.</p>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search company ID..."
          style={{ padding: 12, width: "min(100%, 350px)", border: "1px solid #bcc9d5", margin: "12px 0 20px" }}
        />
        <div style={{ overflowX: "auto" }}>
          <table style={table}>
            <thead>
              <tr style={{ background: "#edf2f7" }}>
                {["Company ID", "Period", "Financial Distress", "Historical Status", "Action"].map(x =>
                  <th key={x} style={cell}>{x}</th>
                )}
              </tr>
            </thead>
            <tbody>
              {filteredCompanies.slice(0, 100).map((c, i) => (
                <tr key={`${c.company_id}-${c.period}-${i}`}>
                  <td style={cell}>{c.company_id}</td>
                  <td style={cell}>{c.period}</td>
                  <td style={cell}>{Number(c.financial_distress).toFixed(5)}</td>
                  <td style={cell}>
                    <span style={{ color: c.actual_status === "Distressed" ? "#b42318" : "#16804a", fontWeight: 600 }}>
                      {c.actual_status}
                    </span>
                  </td>
                  <td style={cell}>
                    <button style={button} onClick={() => openCompany(c.company_id)}>View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ color: "#65758a", marginTop: 15 }}>
          Showing {Math.min(filteredCompanies.length, 100)} of {filteredCompanies.length} matching records.
        </p>
      </div>
    );
  }

  function renderFinancialAnalysis() {
    return (
      <div style={card}>
        <h2 style={heading}>Financial Analysis</h2>
        <p>Select a company to inspect its available historical financial information.</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "20px 0" }}>
          <select value={selectedCompany} onChange={e => {
            setSelectedCompany(e.target.value);
            setCompanyDetails(null);
            setPrediction(null);
          }} style={{ padding: 12, minWidth: 220 }}>
            <option value="">Select Company ID</option>
            {companies.map((c, i) => (
              <option key={`${c.company_id}-${i}`} value={c.company_id}>
                Company {c.company_id}
              </option>
            ))}
          </select>
          <button style={button} disabled={!selectedCompany} onClick={() => openCompany(selectedCompany)}>
            Load Details
          </button>
        </div>
        {companyDetails && (
          <pre style={{ background: "#f2f5f8", padding: 15, overflowX: "auto", whiteSpace: "pre-wrap" }}>
            {JSON.stringify(companyDetails, null, 2)}
          </pre>
        )}
        {!companyDetails && <p style={{ color: "#65758a" }}>Company details will appear here after selection.</p>}
      </div>
    );
  }


  function renderPrediction() {
    const groups = [
      ["Financial Features 01?21", featureNames.slice(0, 21)],
      ["Financial Features 22?42", featureNames.slice(21, 42)],
      ["Financial Features 43?63", featureNames.slice(42, 63)],
      ["Financial Features 64?83", featureNames.slice(63, 83)]
    ];

    const resultItems = Object.entries(prediction?.predictions || {});

    return (
      <div style={card}>
        <h2 style={heading}>Financial Distress Risk Prediction</h2>

        <p style={{ lineHeight: 1.7, color: "#586b7c" }}>
          Enter the 83 financial dataset features and evaluate the input
          using five trained machine learning algorithms.
        </p>

        <div style={{
          background: "#fff8e8",
          border: "1px solid #ead9ad",
          padding: 13,
          margin: "18px 0",
          fontSize: 12,
          lineHeight: 1.7,
          color: "#70551e"
        }}>
          Dataset note: x1?x83 are the original anonymous Kaggle feature names.
          Their individual financial meanings are not documented. Do not
          substitute unrelated financial values.
        </div>

        <div style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          margin: "20px 0",
          alignItems: "center"
        }}>
          <select
            value={selectedCompany}
            onChange={e => setSelectedCompany(e.target.value)}
            style={{ padding: 11, minWidth: 200, border: "1px solid #bcc9d5" }}
          >
            <option value="">Select sample company</option>
            {companies.map((c, i) => (
              <option key={`${c.company_id}-${i}`} value={c.company_id}>
                Company {c.company_id}
              </option>
            ))}
          </select>

          <button style={button} onClick={loadSampleFeatures}>
            Load Sample Data
          </button>

          <button
            style={{ ...button, background: "#657789" }}
            onClick={() => {
              setFeatureValues({});
              setPrediction(null);
              setError("");
            }}
          >
            Clear Form
          </button>
        </div>

        <div style={{
          background: "#edf3f7",
          padding: 14,
          marginBottom: 18,
          color: "#234b6b",
          fontSize: 12
        }}>
          <b>Input status:</b> {Object.values(featureValues).filter(v => v !== "").length} / 83 features entered
        </div>

        {groups.map(([title, fields]) => (
          <section key={title} style={{
            border: "1px solid #dce3e9",
            marginBottom: 20,
            padding: 16,
            background: "#fbfcfd"
          }}>
            <h3 style={{
              color: "#174b78",
              fontSize: 14,
              borderBottom: "1px solid #dce3e9",
              paddingBottom: 10
            }}>
              {title}
            </h3>

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit,minmax(125px,1fr))",
              gap: 12
            }}>
              {fields.map(name => (
                <label key={name} style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 5,
                  fontSize: 11,
                  color: "#506579"
                }}>
                  <b>{name.toUpperCase()}</b>
                  <input
                    type="number"
                    step={["x80", "x82", "x83"].includes(name) ? "1" : "any"}
                    value={featureValues[name] ?? ""}
                    onChange={e => setFeatureValues(previous => ({
                      ...previous,
                      [name]: e.target.value
                    }))}
                    placeholder="Enter value"
                    style={{
                      width: "100%",
                      minWidth: 0,
                      padding: 9,
                      border: "1px solid #bdcbd6",
                      borderRadius: 3
                    }}
                  />
                </label>
              ))}
            </div>
          </section>
        ))}

        <button
          style={{
            ...button,
            padding: "13px 25px",
            background: "#176342",
            fontWeight: 700
          }}
          disabled={predictionLoading}
          onClick={runFeaturePrediction}
        >
          {predictionLoading ? "Analysing..." : "RUN ALL FIVE ALGORITHMS"}
        </button>

        {prediction && (
          <section style={{ marginTop: 30 }}>
            <h2 style={heading}>Prediction Results</h2>

            <div className="stats-grid">
              <Stat
                label="Algorithms Evaluated"
                value={resultItems.length}
                note="Trained classifiers"
              />
              <Stat
                label="Recommended Model"
                value={prediction.recommended_model || "?"}
                note="Selected model"
              />
              <Stat
                label="Predicted Status"
                value={prediction.predictions?.[prediction.recommended_model]?.prediction || "?"}
                note="Recommended model result"
              />
              <Stat
                label="Risk Probability"
                value={
                  prediction.predictions?.[prediction.recommended_model]
                    ? prediction.predictions[prediction.recommended_model].risk_probability + "%"
                    : "?"
                }
                note="Estimated probability"
              />
            </div>

            <h3 style={{ marginTop: 25, color: "#174b78" }}>
              Five Algorithm Comparison
            </h3>

            <div style={{ overflowX: "auto" }}>
              <table style={table}>
                <thead>
                  <tr style={{ background: "#edf2f7" }}>
                    {["Algorithm", "Prediction", "Risk Probability", "Accuracy", "Precision", "Recall", "F1 Score"].map(x =>
                      <th key={x} style={cell}>{x}</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {resultItems.map(([name, result]) => {
                    const metric = models.find(m => m.model === name) || {};
                    return (
                      <tr key={name}>
                        <td style={cell}><b>{name}</b></td>
                        <td style={{
                          ...cell,
                          color: result.prediction === "Distressed" ? "#b42318" : "#16804a",
                          fontWeight: 700
                        }}>
                          {result.prediction}
                        </td>
                        <td style={cell}>{result.risk_probability.toFixed(2)}%</td>
                        <td style={cell}>{metric.accuracy != null ? (metric.accuracy * 100).toFixed(2) + "%" : "?"}</td>
                        <td style={cell}>{metric.precision != null ? (metric.precision * 100).toFixed(2) + "%" : "?"}</td>
                        <td style={cell}>{metric.recall != null ? (metric.recall * 100).toFixed(2) + "%" : "?"}</td>
                        <td style={cell}>{metric.f1_score != null ? (metric.f1_score * 100).toFixed(2) + "%" : "?"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{
              background: "#edf3f7",
              borderLeft: "4px solid #34749b",
              padding: 15,
              marginTop: 20,
              lineHeight: 1.8,
              fontSize: 12
            }}>
              <b>Interpretation:</b> Risk probability is the model-estimated
              probability of the distressed class. Accuracy, precision, recall
              and F1-score are separate test-dataset evaluation metrics; they
              are not the confidence or accuracy of this individual prediction.
            </div>
          </section>
        )}

        <p style={{ color: "#65758a", fontSize: 11, marginTop: 25, lineHeight: 1.7 }}>
          Academic research demonstration using historical Kaggle data.
          Predictions are experimental and should not be treated as verified
          financial assessments or investment advice.
        </p>
      </div>
    );
  }

  function renderModels() {
    return (
      <div style={card}>
        <h2 style={heading}>Machine Learning Model Performance</h2>
        <p>Evaluation results from the trained models on the held-out test dataset.</p>
        <div style={{ overflowX: "auto", marginTop: 20 }}>
          <table style={table}>
            <thead>
              <tr style={{ background: "#edf2f7" }}>
                {["Algorithm", "Accuracy", "Precision", "Recall", "F1 Score", "ROC-AUC"].map(x =>
                  <th key={x} style={cell}>{x}</th>
                )}
              </tr>
            </thead>
            <tbody>
              {models.map(m => (
                <tr key={m.model}>
                  <td style={cell}><b>{m.model}</b></td>
                  <td style={cell}>{(m.accuracy * 100).toFixed(2)}%</td>
                  <td style={cell}>{(m.precision * 100).toFixed(2)}%</td>
                  <td style={cell}>{(m.recall * 100).toFixed(2)}%</td>
                  <td style={cell}>{(m.f1_score * 100).toFixed(2)}%</td>
                  <td style={cell}>{(m.roc_auc * 100).toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ marginTop: 20 }}>
          <b>Best F1-score:</b> {dashboard?.best_model || "—"}
        </p>
        <p style={{ color: "#65758a" }}>
          Accuracy alone can be misleading because distressed observations are much less common than healthy observations.
        </p>
      </div>
    );
  }

  function renderNetwork() {
    const nodes = network?.nodes || [];
    return (
      <div style={card}>
        <h2 style={heading}>Company Similarity Network Analysis</h2>
        <div className="stats-grid">
          <Stat label="Network Nodes" value={network?.total_nodes ?? "—"} note="Companies" />
          <Stat label="Network Edges" value={network?.total_edges ?? "—"} note="Similarity connections" />
          <Stat label="Similarity Threshold" value={network?.similarity_threshold ?? "—"} note="Cosine similarity" />
          <Stat label="Network Records" value={nodes.length} note="Company nodes returned" />
        </div>
        <h3 style={{ marginTop: 25 }}>Network Node Records</h3>
        <div style={{ overflowX: "auto", maxHeight: 450, overflowY: "auto" }}>
          <table style={table}>
            <thead>
              <tr style={{ background: "#edf2f7" }}>
                {["Company ID", "Connections (Degree)", "Community", "Status"].map(x =>
                  <th key={x} style={cell}>{x}</th>
                )}
              </tr>
            </thead>
            <tbody>
              {nodes.slice(0, 100).map(node => (
                <tr key={node.id}>
                  <td style={cell}>{node.id}</td>
                  <td style={cell}>{node.degree}</td>
                  <td style={cell}>{node.community}</td>
                  <td style={cell}>{node.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ color: "#65758a", marginTop: 15 }}>
          Showing up to 100 nodes. A degree of zero means no connection was found above the selected similarity threshold.
        </p>
      </div>
    );
  }

  function renderAbout() {
    return (
      <div style={card}>
        <h2 style={heading}>About the Project</h2>
        <h3>A Hybrid Network Analysis and Machine Learning Model for Enhanced Financial Distress Prediction</h3>
        <p style={{ lineHeight: 1.9 }}>
          This academic project combines financial feature analysis, company
          similarity networks, network characteristics and machine learning
          classifiers to support financial distress prediction.
        </p>
        <h3>Machine Learning Algorithms</h3>
        <ul>
          <li>Logistic Regression</li>
          <li>K-Nearest Neighbors</li>
          <li>Support Vector Machine</li>
          <li>Decision Tree</li>
          <li>Random Forest</li>
        </ul>
        <h3>Network Analysis</h3>
        <p>Company records are represented as network nodes. Similarity-based connections and community information are used to explore relationships between companies.</p>
        <h3>Dataset Disclosure</h3>
        <p>This implementation currently uses a historical Kaggle research dataset containing 422 anonymous companies and 3,672 observations. It is not a live Indian company financial database.</p>
      </div>
    );
  }

  function Stat({ label, value, note }) {
    return (
      <div className="stat-card">
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        <div className="stat-note">{note}</div>
      </div>
    );
  }

  function content() {
    switch (active) {
      case "Dashboard": return renderDashboard();
      case "Company Directory": return renderCompanies();
      case "Financial Analysis": return renderFinancialAnalysis();
      case "Risk Prediction": return renderPrediction();
      case "Network Analysis": return renderNetwork();
      case "Model Performance": return renderModels();
      case "About Project": return renderAbout();
      default: return renderHome();
    }
  }

  return (
    <div className="site-shell">
      <div className="top-strip">
        <div className="container top-inner">
          <span>Academic Project Portal</span>
          <span>Financial Risk Research & Analysis</span>
          <span className="top-right">English | Accessibility</span>
        </div>
      </div>

      <header className="masthead">
        <div className="container brand-row">
          <div className="seal">FI</div>
          <div className="brand-copy">
            <div className="eyebrow">RESEARCH & ANALYTICS PLATFORM</div>
            <h1>FINANCIAL INTELLIGENCE PORTAL</h1>
            <p>Financial Distress Monitoring & Early Warning System</p>
          </div>
          <div className="project-tag">
            <strong>HYBRID MODEL</strong>
            <span>Network Analysis + Machine Learning</span>
          </div>
        </div>
      </header>

      <nav className="main-nav">
        <div className="container nav-inner">
          {navItems.map(item => (
            <button key={item}
              className={active === item ? "nav-link active" : "nav-link"}
              onClick={() => navigate(item)}>
              {item}
            </button>
          ))}
        </div>
      </nav>

      <main className="container" style={{ minHeight: 500, paddingTop: 30, paddingBottom: 40 }}>
        {loading && <div style={card}>Connecting to financial analysis backend...</div>}

        {error && (
          <div style={{ background: "#fff1f0", border: "1px solid #e7b6b2", padding: 15, marginBottom: 20, color: "#a12820" }}>
            {error}
            <button onClick={() => { setError(""); loadData(); }} style={{ ...button, marginLeft: 15 }}>
              Retry
            </button>
          </div>
        )}

        {!loading && content()}

        {!loading && (
          <div style={{ textAlign: "right", marginTop: 20 }}>
            <button style={button} onClick={loadData}>Refresh Backend Data</button>
          </div>
        )}
      </main>

      <footer className="footer">
        <div className="container footer-main">
          <div>
            <div className="footer-brand">FINANCIAL INTELLIGENCE PORTAL</div>
            <p>Academic project demonstration for financial distress prediction.</p>
          </div>
          <div>
            <strong>PROJECT MODULES</strong>
            <p>Financial Analysis · Network Analysis · Machine Learning</p>
          </div>
          <div>
            <strong>DISCLAIMER</strong>
            <p>Independent academic project. Historical research data, not official government or live market data.</p>
          </div>
        </div>
        <div className="footer-bottom">
          <div className="container">© 2026 Financial Intelligence Portal · Academic Demonstration</div>
        </div>
      </footer>
    </div>
  );
}

export default App;
