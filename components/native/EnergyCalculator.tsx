"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { dailyEnergy, leanEnergy, factors, inchesToCm, poundsToKg } from "@/lib/tdee";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

const initial = { age:"", sex:"5", weight:"", cm:"", ft:"", inches:"", fat:"", activity:"1.2" };
type Key = keyof typeof initial;
type Energy = ReturnType<typeof dailyEnergy> & { leanMass?: number };
const fmt = (n:number, digits=0) => n.toLocaleString("en-US", { maximumFractionDigits: digits });
const convert = (n:number) => String(Number(n.toFixed(8)));

export function EnergyCalculator({t, lean=false}:{t:UiStrings; lean?:boolean}) {
  const [metric, units] = useState(false);
  const [v,set] = useState(initial);
  const [result,answer] = useState<Energy|null>(null);
  const output = useRef<HTMLElement>(null);
  const id = lean ? "lean-energy" : "daily-energy";
  const activity = [t.sedentary,t.lightly,t.moderately,t.very,t.extra];
  const weight = metric ? t.weightKg : t.weightLb;
  const needed: [Key,string][] = lean ? [["weight",weight],["fat",t.fat]] : [["age",t.age],["weight",weight],metric ? ["cm",t.heightCm] : ["ft",t.feet]];
  const missing = needed.find(([k])=>!v[k]);
  useEffect(()=>{const el=output.current;if(result&&el&&el.getBoundingClientRect().top+120>innerHeight) el.scrollIntoView({block:"start"});},[result]);
  function change(key:Key,value:string){set(old=>({...old,[key]:value}));answer(null);}
  function switchUnits(next:boolean){
    if(next===metric)return;
    set(old=>{
      const total=Number(old.cm)/inchesToCm, ft=Math.floor(total/12+1e-9);
      return {...old,weight:old.weight?convert(next?Number(old.weight)*poundsToKg:Number(old.weight)/poundsToKg):"",...(next?{cm:old.ft||old.inches?convert((Number(old.ft)*12+Number(old.inches))*inchesToCm):""}:{ft:old.cm?String(ft):"",inches:old.cm?convert(Math.max(0,total-ft*12)):""})};
    });units(next);
  }
  function calculate(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(missing){e.currentTarget.querySelector<HTMLInputElement>(`#${id}-${missing[0]}`)?.focus();return;}
    if(!e.currentTarget.reportValidity())return;
    const kg=Number(v.weight)*(metric?1:poundsToKg), cm=metric?Number(v.cm):(Number(v.ft)*12+Number(v.inches))*inchesToCm, factor=Number(v.activity);
    answer(lean?leanEnergy(kg,Number(v.fat),factor):dailyEnergy(kg,cm,Number(v.age),Number(v.sex),factor));
  }
  function field(key:Key,label:string,min:number,max:number,placeholder:string,hook?:string,required=true){return <label>{label}<input id={`${id}-${key}`} name={hook??key} data-capability-input={hook} type="number" inputMode="decimal" min={min} max={max} step="any" placeholder={placeholder} required={required} value={v[key]} onChange={e=>change(key,e.target.value)}/></label>;}
  return <section className={`bench${lean?" bench-lean":""}`} id="calculator" aria-label={t.calculator}>
    <form className="fields" data-capability={id} data-operation="formula" noValidate onSubmit={calculate}>
      <fieldset className="units"><legend>{t.units}</legend><div>{[false,true].map(m=><label key={String(m)}><input type="radio" name="units" checked={metric===m} onChange={()=>switchUnits(m)}/>{m?t.metric:t.imperial}</label>)}</div></fieldset>
      <div className="field-grid">
        {!lean&&<>{field("age",t.age,18,120,"30","age_years")}<label>{t.sex}<select name="sex_term" data-capability-input="sex_term" value={v.sex} onChange={e=>change("sex",e.target.value)}><option value="5">{t.male}</option><option value="-161">{t.female}</option></select></label></>}
        {field("weight",weight,1,metric?700:1550,metric?"82":"180","weight_kg")}
        {lean?field("fat",t.fat,1,99,"20","body_fat"):metric?field("cm",t.heightCm,60,300,"178","height_cm"):<div className="height-fields">{field("ft",t.feet,1,9,"5","height_cm")}{field("inches",t.inches,0,11.99999999,"10",undefined,false)}</div>}
        <label className="activity-field">{t.activity}<select name="activity_factor" data-capability-input="activity_factor" value={v.activity} onChange={e=>change("activity",e.target.value)}>{factors.map((f,i)=><option key={f} value={f}>{activity[i]} ×{f}</option>)}</select></label>
      </div>
      <button type="submit" className="energy-primary" data-capability-run aria-disabled={Boolean(missing)}>{missing?formatMessage(t.missing,{field:missing[1].toLowerCase()}):t.calculate}</button>
      <p className="energy-note">{t.private}</p>
    </form>
    {result&&<section className="readout" ref={output} data-capability={id} data-state="success" aria-label={t.result}>
      <p>{t.maintenance}</p><output className="energy-value" data-tool-output data-capability-output aria-live="polite">{fmt(result.maintenance)} <small>{t.calories}</small></output>
      <dl><div><dt>{t.resting}</dt><dd>{fmt(result.bmr)} {t.calories}</dd></div>{result.leanMass!==undefined&&<div><dt>{t.leanMass}</dt><dd>{fmt(result.leanMass,3)} kg</dd></div>}</dl>
      <details><summary>{t.working}</summary><p>{result.terms.map((x,i)=>`${i?(x<0?" − ":" + "):""}${fmt(Math.abs(x),3)}`).join("")} ≈ {fmt(result.bmr,3)}</p><p>{fmt(result.bmr,3)} × {result.factor} ≈ {fmt(result.bmr*result.factor,3)}</p><p className="energy-note">{t.rounded}</p></details>
      <details><summary>{t.compare}</summary><table><thead><tr><th scope="col">{t.activity}</th><th scope="col">{t.multiplier}</th><th scope="col">{t.calories}</th></tr></thead><tbody>{result.activity.map(({factor,calories},i)=><tr key={factor} className={factor===result.factor?"is-current":undefined}><th scope="row">{activity[i]}{factor===result.factor&&` — ${t.chosen}`}</th><td>×{factor}</td><td>{fmt(calories)}</td></tr>)}</tbody></table></details>
    </section>}
  </section>;
}
