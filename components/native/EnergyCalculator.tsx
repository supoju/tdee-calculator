"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { dailyEnergy, leanEnergy, factors, inchesToCm, poundsToKg } from "@/lib/tdee";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

const initial = { age:"", sex:"5", weight:"", cm:"", ft:"", inches:"", fat:"", activity:"1.2" };
type Key = keyof typeof initial;
type Energy = ReturnType<typeof dailyEnergy> & { leanMass?: number };
type Submission = { state: "idle" } | { state: "error"; fieldId: string; message: string } | { state: "success"; result: Energy };
const idle: Submission = { state: "idle" };
const fmt = (n:number, digits=0) => n.toLocaleString("en-US", { maximumFractionDigits: digits });
const convert = (n:number) => String(Number(n.toFixed(8)));

export function EnergyCalculator({t, lean=false}:{t:UiStrings; lean?:boolean}) {
  const [metric, units] = useState(true);
  const [v,set] = useState(initial);
  const [submission, setSubmission] = useState<Submission>(idle);
  const result = submission.state === "success" ? submission.result : null;
  const output = useRef<HTMLElement>(null);
  const id = lean ? "lean-energy" : "daily-energy";
  const activity = [t.sedentary,t.lightly,t.moderately,t.very,t.extra];
  const weight = metric ? t.weightKg : t.weightLb;
  useEffect(()=>{const el=output.current;if(result&&el&&el.getBoundingClientRect().top+120>innerHeight) el.scrollIntoView({block:"start"});},[result]);
  function change(key:Key,value:string){set(old=>({...old,[key]:value}));setSubmission(idle);}
  function switchUnits(next:boolean){
    if(next===metric)return;
    set(old=>{
      const total=Number(old.cm)/inchesToCm, ft=Math.floor(total/12+1e-9);
      return {...old,weight:old.weight?convert(next?Number(old.weight)*poundsToKg:Number(old.weight)/poundsToKg):"",...(next?{cm:old.ft||old.inches?convert((Number(old.ft)*12+Number(old.inches))*inchesToCm):""}:{ft:old.cm?String(ft):"",inches:old.cm?convert(Math.max(0,total-ft*12)):""})};
    });units(next);setSubmission(idle);
  }
  function calculate(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const form = e.currentTarget;
    for (const input of form.querySelectorAll<HTMLInputElement>('input[type="number"]')) {
      const validity = input.validity;
      if (validity.valid) continue;
      const field = input.labels?.[0]?.textContent?.trim() || input.name;
      const template = validity.badInput ? t.energyNumber : validity.valueMissing ? t.energyRequired : t.energyRange;
      const message = formatMessage(template, {field, min: input.min, max: input.max});
      setSubmission({state: "error", fieldId: input.id, message});
      input.focus();
      return;
    }
    const kg=Number(v.weight)*(metric?1:poundsToKg), cm=metric?Number(v.cm):(Number(v.ft)*12+Number(v.inches))*inchesToCm, factor=Number(v.activity);
    setSubmission({state: "success", result: lean ? leanEnergy(kg,Number(v.fat),factor) : dailyEnergy(kg,cm,Number(v.age),Number(v.sex),factor)});
  }
  function field(key:Key,label:string,min:number,max:number,placeholder:string,hook?:string,required=true){return <label>{label}<input id={`${id}-${key}`} name={hook??key} data-capability-input={hook} type="number" inputMode="decimal" min={min} max={max} step="any" placeholder={placeholder} required={required} aria-invalid={submission.state === "error" && submission.fieldId === `${id}-${key}` || undefined} aria-describedby={submission.state === "error" && submission.fieldId === `${id}-${key}` ? `${id}-output` : undefined} value={v[key]} onChange={e=>change(key,e.target.value)}/></label>;}
  return <section className={`bench${lean?" bench-lean":""}`} id="calculator" aria-label={t.calculator} data-capability={id} data-operation="formula" data-state={submission.state}>
    <form className="fields" noValidate onSubmit={calculate}>
      <fieldset className="units"><legend>{t.units}</legend><div>{[false,true].map(m=><label key={String(m)}><input type="radio" name="units" checked={metric===m} onChange={()=>switchUnits(m)}/>{m?t.metric:t.imperial}</label>)}</div></fieldset>
      <div className="field-grid">
        {!lean&&<>{field("age",t.age,18,120,"30","age_years")}<label>{t.sex}<select name="sex_term" data-capability-input="sex_term" value={v.sex} onChange={e=>change("sex",e.target.value)}><option value="5">{t.male}</option><option value="-161">{t.female}</option></select></label></>}
        {field("weight",weight,1,metric?700:1550,metric?"82":"180",metric?"weight_kg":undefined)}
        {lean?field("fat",t.fat,1,99,"20","body_fat"):metric?field("cm",t.heightCm,60,300,"178","height_cm"):<div className="height-fields">{field("ft",t.feet,1,9,"5")}{field("inches",t.inches,0,11.99999999,"10",undefined,false)}</div>}
        <label className="activity-field">{t.activity}<select name="activity_factor" data-capability-input="activity_factor" value={v.activity} onChange={e=>change("activity",e.target.value)}>{factors.map((f,i)=><option key={f} value={f}>{activity[i]} ×{f}</option>)}</select></label>
      </div>
      <button type="submit" className="ss-primary energy-primary" data-capability-run data-jtbd-action>{t.calculate}</button>
      <p className="energy-note">{t.private}</p>
    </form>
    <section className={result ? "readout" : undefined} ref={output} aria-label={result ? t.result : undefined}>
      {result && <p>{lean ? t.maintenance : "Estimated daily maintenance calories"}</p>}
      <output id={`${id}-output`} className={result ? "energy-value" : undefined} data-tool-output data-capability-output aria-live={submission.state === "error" ? "assertive" : "polite"} aria-atomic="true">
        {result ? <>{fmt(result.maintenance)} <small>{t.calories}</small></> : submission.state === "error" ? submission.message : null}
      </output>
      {result && <>
      {!lean && <p><a href="/methodology/">Check how accurate your estimate is</a></p>}
      <dl><div><dt>{t.resting}</dt><dd>{fmt(result.bmr)} {t.calories}</dd></div>{result.leanMass!==undefined&&<div><dt>{t.leanMass}</dt><dd>{fmt(result.leanMass,3)} kg</dd></div>}</dl>
      <details><summary>{t.working}</summary><p>{result.terms.map((x,i)=>`${i?(x<0?" − ":" + "):""}${fmt(Math.abs(x),3)}`).join("")} ≈ {fmt(result.bmr,3)}</p><div className="bmr-contributions" aria-hidden="true">{result.terms.map((term,index)=><span key={index} className={term<0?"is-minus":undefined} style={{flexGrow:Math.abs(term)}}/>)}</div><p>{fmt(result.bmr,3)} × {result.factor} ≈ {fmt(result.bmr*result.factor,3)}</p><p className="energy-note">{t.rounded}</p></details>
      <details><summary>{t.compare}</summary><table><thead><tr><th scope="col">{t.activity}</th><th scope="col">{t.multiplier}</th><th scope="col">{t.calories}</th></tr></thead><tbody>{result.activity.map(({factor,calories},i)=><tr key={factor} className={factor===result.factor?"is-current":undefined}><th scope="row">{activity[i]}{factor===result.factor&&` — ${t.chosen}`}</th><td>×{factor}</td><td>{fmt(calories)}</td></tr>)}</tbody></table></details>
      </>}
    </section>
  </section>;
}
