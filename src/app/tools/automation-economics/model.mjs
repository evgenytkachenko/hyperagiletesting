// Planning estimates only. Human effort and machine runtime are different units.
export const defaults={runsPerMonth:20,manualMinutesPerRun:90,automatedHumanMinutesPerRun:15,maintenanceHoursPerMonth:8,buildHours:80,loadedHourlyCost:70,monthlyToolCost:100,automatedMachineMinutesPerRun:30};
export const fields=[
 ["runsPerMonth","Regression runs per month",0,10000],
 ["manualMinutesPerRun","Human minutes per manual run",0,100000],
 ["automatedHumanMinutesPerRun","Human minutes per automated run (review and triage)",0,100000],
 ["maintenanceHoursPerMonth","Ongoing maintenance hours per month",0,100000],
 ["buildHours","Initial automation build hours",0,100000],
 ["loadedHourlyCost","Loaded cost per human hour ($)",0,100000],
 ["monthlyToolCost","Incremental monthly tooling and compute ($)",0,10000000],
 ["automatedMachineMinutesPerRun","Automated machine minutes per run",0,100000],
];
export function estimate(input){
 for(const [key,label,min,max] of fields){const v=input?.[key];if(typeof v!=="number"||!Number.isFinite(v)||v<min||v>max)throw Error(label+" must be between "+min+" and "+max+".");}
 const {runsPerMonth,manualMinutesPerRun,automatedHumanMinutesPerRun,maintenanceHoursPerMonth,buildHours,loadedHourlyCost,monthlyToolCost,automatedMachineMinutesPerRun}=input;
 const baselineHours=runsPerMonth*manualMinutesPerRun/60;
 const futureHours=runsPerMonth*automatedHumanMinutesPerRun/60+maintenanceHoursPerMonth;
 const netHours=baselineHours-futureHours;
 const monthlyValue=netHours*loadedHourlyCost-monthlyToolCost;
 const upfront=buildHours*loadedHourlyCost;
 return {baselineHours,futureHours,netHours,monthlyValue,upfront,machineHours:runsPerMonth*automatedMachineMinutesPerRun/60,paybackMonths:monthlyValue>0?upfront/monthlyValue:null,yearOneValue:12*monthlyValue-upfront,yearOneNetHours:12*netHours-buildHours};
}
