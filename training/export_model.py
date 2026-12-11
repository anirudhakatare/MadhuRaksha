"""Train the small logistic model on the Pima data and export it as model.json for the website.
Run:  python export_model.py   (needs pandas, scikit-learn; reads diabetes.csv next to it)"""
import json, numpy as np, pandas as pd
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.metrics import precision_recall_curve, roc_auc_score

df = pd.read_csv("diabetes.csv")                       # header row: Pregnancies,Glucose,...,Outcome
for c in ["Glucose", "BMI"]:
    df[c] = df[c].replace(0, np.nan)                   # an impossible zero means "not measured"
# Blood pressure is left out on purpose: after accounting for the other factors it showed no clear effect in this data
# (its coefficient even points the wrong way), so it is used for advice only.
FEATURES = ["Glucose", "BMI", "Age", "DiabetesPedigreeFunction"]
X, y = df[FEATURES], df["Outcome"]

pipe = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), LogisticRegression(max_iter=1000))
oof = cross_val_predict(pipe, X, y, cv=StratifiedKFold(5, shuffle=True, random_state=7), method="predict_proba")[:, 1]
_, rec, thr = precision_recall_curve(y, oof)
cutoff = float(thr[np.where(rec[:-1] >= 0.85)[0].max()])    # catches about 85% of diabetic patients
pipe.fit(X, y)
sc, lr = pipe.named_steps["standardscaler"], pipe.named_steps["logisticregression"]
model = {"features": FEATURES, "mean": sc.mean_.tolist(), "scale": sc.scale_.tolist(),
         "coef": lr.coef_[0].tolist(), "intercept": float(lr.intercept_[0]), "cutoff": cutoff,
         "n_train": int(len(df)), "cv_auc": round(float(roc_auc_score(y, oof)), 3)}
json.dump(model, open("model.json", "w"), indent=1)
print(json.dumps(model, indent=1))
