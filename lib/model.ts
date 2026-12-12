// Pure model + advice logic, ported unchanged from index.html
export const M = {"features":["Glucose","BMI","Age","DiabetesPedigreeFunction"],"mean":[121.65625,32.45520833333333,33.240885416666664,0.47187630208333325],"scale":[30.418462775166116,6.870699333517456,11.752572645994181,0.3311128160286291],"coef":[1.0598970726698276,0.6024469260962064,0.3423683700510713,0.2630934132926096],"intercept":-0.8392241517104905,"cutoff":0.23801037333279115,"n_train":768,"cv_auc":0.833};
export function risk(glucose, bmi, age, pedigree){
  const x = [glucose, bmi, age, pedigree];
  let z = M.intercept;
  for (let i = 0; i < x.length; i++) z += M.coef[i] * (x[i] - M.mean[i]) / M.scale[i];
  return 1 / (1 + Math.exp(-z));
}

export const FAMILY = {"None":0.25,"One parent":0.50,"Sibling":0.60,"Both parents":0.90};   // approximate pedigree scores

const REF = {glucose:100, bmi:22, ped:0.25};                                          // healthy reference values for comparison

export type Inputs = { sex:string; diet:string; family:string; activity:string; age:number; height:number; weight:number; waist:number; glucose:number; sbp:number; dbp:number };

function pips(n){ let h = '<div class="pips">'; for (let i = 0; i < 5; i++) h += '<div class="pip' + (i < n ? ' on' : '') + '"></div>'; return h + '</div>'; }
function driver(title, value, badge, level, delta, desc, note?){
  const col = level >= 3 ? "#FBBF24" : "#5EEAD4", adds = delta * 100 >= 0.5;
  const dtxt = adds ? "+" + Math.round(delta * 100) + " pts" : (note || "no added risk"), dcol = adds ? col : "#94A3B8";
  return '<div class="dc"><div class="r"><span class="t">' + title + '</span><span class="mini" style="color:' + col + ';border-color:' + col + '55;background:' + col + '1A">' + badge + '</span></div>' +
    '<div class="r"><span class="v">' + value + '</span><span style="font-size:12px;font-weight:700;color:' + dcol + '">' + dtxt + '</span></div>' + pips(level) + '<div class="d">' + desc + '</div></div>';
}
function actCard(cls, t, d){ return '<div class="act ' + cls + '"><i></i><div><b>' + t + '</b><span>' + d + '</span></div></div>'; }


export function bmiOf(h:number,w:number){ return Math.round(w / Math.pow(h/100,2) * 10) / 10; }

export function compute(S: Inputs){
  const { age, waist, glucose, sbp, dbp } = S;
  const bmi = bmiOf(S.height, S.weight);
  const ped = FAMILY[S.family];
  const p = risk(glucose, bmi, age, ped), pct = Math.round(p * 100), flagged = p >= M.cutoff;
  const dGlu = Math.max(0, p - risk(REF.glucose, bmi, age, ped)), dBmi = Math.max(0, p - risk(glucose, REF.bmi, age, ped)), dFam = Math.max(0, p - risk(glucose, bmi, age, REF.ped));

  let tier, tcol, g0, g1, headline;
  if (p < 0.20){ tier = "Low"; tcol = "#2DD4BF"; g0 = "#14B8A6"; g1 = "#5EEAD4"; headline = "Your estimated risk is low"; }
  else if (p < 0.45){ tier = "Moderate"; tcol = "#FBBF24"; g0 = "#F59E0B"; g1 = "#FBBF24"; headline = "Your estimated risk is moderate"; }
  else { tier = "High"; tcol = "#FB923C"; g0 = "#EA580C"; g1 = "#F59E0B"; headline = "Your estimated risk is high"; }
  const C = 2 * Math.PI * 48, off = C * (1 - Math.max(p, 0.02));

  const gB = glucose >= 200 ? ["Diabetes range", 5] : glucose >= 140 ? ["Prediabetes range", glucose >= 170 ? 4 : 3] : ["Normal range", glucose >= 120 ? 2 : 1];
  const bB = bmi >= 30 ? ["Obese", 5] : bmi >= 25 ? ["Elevated", bmi >= 27.5 ? 4 : 3] : bmi >= 23 ? ["Borderline", 2] : ["Lean", 1];
  const pB = (sbp >= 140 || dbp >= 90) ? ["High", 5] : (sbp >= 130 || dbp >= 80) ? ["Raised", 3] : sbp >= 120 ? ["Elevated", 2] : ["Normal", 1];
  const actLvl = {Low:4, Medium:2, High:1}[S.activity], famLvl = {"None":1,"One parent":3,"Sibling":3,"Both parents":5}[S.family];
  const actTxt = {Low:"Under 150 min/week. Building up is the single best habit change.", Medium:"A good base. Aim for 150+ min/week and add 2 strength days.", High:"Excellent. Keep it up."}[S.activity];

  const drivers =
    driver("Glucose", glucose + " mg/dL", gB[0], gB[1], dGlu, "Compared with a healthy 100 mg/dL after the glucose drink.") +
    driver("BMI", bmi.toFixed(1), bB[0], bB[1], dBmi, "Compared with a BMI of 22. Using India-specific cut-offs.") +
    driver("Family history", S.family, "Genetic", famLvl, dFam, "Approximate: the dataset scores how many relatives had diabetes.") +
    driver("Blood pressure", sbp + "/" + dbp, pB[0], pB[1], 0, "Matters for your heart and kidneys. Not part of this score.", "not in score") +
    driver("Activity", S.activity, "Advice only", actLvl, 0, actTxt, "not in score") +
    driver("Age", age + " yrs", age >= 45 ? "Higher risk" : "Younger", age >= 60 ? 4 : age >= 45 ? 3 : 1, 0, "Risk rises with age. It counts in the score but cannot be changed.", "counted");

  /* advice (guideline-style thresholds, Asian Indian cut-offs for BMI and waist) */
  const waistCut = S.sex === "Male" ? 35.5 : 31.5, prev = [], med = [];
  if (bmi >= 23) prev.push(["Move towards a healthier weight", "Aim to lose 5-7% of your body weight gradually. Asian Indians are at higher risk at lower BMI, so even a few kilos help."]);
  if (waist >= waistCut) prev.push(["Reduce belly fat", "Your waist (" + waist + " in) is above the " + waistCut + " in limit for " + S.sex.toLowerCase() + "s. Belly fat raises insulin resistance more than weight alone."]);
  if (S.activity !== "High") prev.push(["Build up exercise", "Work towards 150 minutes a week of brisk walking, cycling or similar (30 minutes, 5 days), plus 2 days of strength work."]);
  prev.push({
    "Rice-heavy": ["Shift your plate", "Replace part of polished white rice with millets (ragi, jowar, bajra) or brown rice, and add dal and vegetables to fill half the plate."],
    "Roti-based": ["Upgrade your rotis", "Choose whole-wheat, multigrain or millet rotis, and pair them with dal, vegetables and curd rather than extra rice or fried sides."],
    "Millet-based": ["Keep your millets", "A millet-based diet is a good base. Watch fried snacks and sugary drinks."],
    "Sweets often": ["Cut sugar spikes", "Keep mithai, sugary chai and cold drinks for occasional treats and choose fruit or nuts as snacks."]
  }[S.diet]);
  if (sbp >= 130 || dbp >= 80) prev.push(["Lower salt", "Cut down on pickles, papad, namkeen and added salt, and get your blood pressure re-checked within a few weeks."]);
  if (S.family !== "None") prev.push(["Screen more often", "Because of your family history, test your blood sugar every year even if results look fine."]);

  if (glucose >= 200) med.push(["See a doctor soon", "Your glucose is in the diabetes range on this test. A doctor must confirm it with repeat tests (fasting glucose and HbA1c) and discuss treatment."]);
  else if (glucose >= 140) med.push(["See a doctor in the next few weeks", "Your glucose is in the prediabetes range. Ask for HbA1c and fasting glucose tests and about a diabetes-prevention programme."]);
  else if (flagged) med.push(["Get a blood sugar test", "Your profile is above the screening cut-off, so ask for fasting glucose and HbA1c tests."]);
  else med.push(["Routine check-up", "Test your blood sugar every 1 to 3 years, or yearly if you have risk factors."]);
  if (sbp >= 140 || dbp >= 90) med.push(["Check your blood pressure", "Your reading is clearly high (140/90 or above). Please have a doctor check it."]);

  const lead = "In the real patient data this model learned from, about " + pct + " in 100 people with a profile like yours had diabetes.";
  const cta = flagged ? "Your profile is above the screening cut-off, so a proper blood sugar test is advised." : "Your profile is below the screening cut-off. Keep up healthy habits and check regularly.";

  const panelHtml =
    '<svg class="mandala" fill="none" stroke="currentColor" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" stroke-dasharray="2 2" stroke-width="0.8"/><circle cx="50" cy="50" r="35" stroke-width="0.6"/><circle cx="50" cy="50" r="25" stroke-width="0.5"/><path d="M50 5 Q65 50 50 95 Q35 50 50 5" stroke-width="0.6"/><path d="M5 50 Q50 65 95 50 Q50 35 5 50" stroke-width="0.6"/><path d="M18 18 Q50 50 82 82 Q50 50 18 18" stroke-width="0.6"/><path d="M82 18 Q50 50 18 82 Q50 50 82 18" stroke-width="0.6"/></svg>' +
    '<div class="center"><span class="tag"><span class="dot" style="background:#2DD4BF"></span>Dynamic clinical assessment</span>' +
    '<div class="gauge"><svg viewBox="0 0 120 120" width="176" height="176" role="img" aria-label="Estimated risk ' + pct + ' percent"><defs><linearGradient id="rg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="' + g0 + '"/><stop offset="100%" stop-color="' + g1 + '"/></linearGradient></defs>' +
    '<circle cx="60" cy="60" r="48" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="10"/><circle class="arc" cx="60" cy="60" r="48" fill="none" stroke="url(#rg)" stroke-width="11" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/></svg>' +
    '<div class="num"><span class="big">' + pct + '%</span><span class="cap">Estimated risk</span></div></div>' +
    '<span class="badge" style="color:' + tcol + ';border-color:' + tcol + '66;background:' + tcol + '1F"><span class="dot" style="background:' + tcol + '"></span>' + tier + ' risk</span>' +
    '<div class="head">' + headline + '</div><p class="lead">' + lead + '</p><div class="cta">' + cta + '</div></div>' +
    '<h3 class="sech">What is driving your result</h3><div class="grid">' + drivers + '</div>' +
    '<h3 class="sech">Your action plan</h3>' + prev.slice(0, 5).map(a => actCard("", a[0], a[1])).join("") +
    '<h3 class="sech">Medical follow-up</h3>' + med.map(a => actCard("med", a[0], a[1])).join("");
  return { panelHtml, p, pct, bmi, ped };
}

export function simulate(S: Inputs, p:number, pct:number, ped:number, sg:number, sb:number){
  const p2 = risk(sg, sb, S.age, ped), diff = (p2 - p) * 100;
  const col = diff < -0.5 ? "#5EEAD4" : diff > 0.5 ? "#FBBF24" : "#CBD5E1", word = diff < -0.5 ? "lower than now" : diff > 0.5 ? "higher than now" : "the same as now";
  return '<span class="n">' + Math.round(p2 * 100) + '%</span><span class="l" style="color:' + col + '">' + Math.abs(Math.round(diff)) + ' points ' + word + ' (' + pct + '%)</span>';
}
