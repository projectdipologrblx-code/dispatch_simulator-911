// Optional Pyodide worker entry point. The first build uses a lightweight JS fallback.
let pyodide=null;
self.onmessage=async({data})=>{
 if(data.type==="INIT"){
  try{
   importScripts("https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js");
   pyodide=await loadPyodide();
   self.postMessage({type:"READY",engine:"Pyodide"});
  }catch(error){self.postMessage({type:"FALLBACK",message:"Pyodide could not load; using JavaScript simulation fallback."});}
 }
 if(data.type==="SIMULATE"){
  const incident=data.incident;
  const growth={Low:.04,Moderate:.09,High:.15,Critical:.22}[incident.severity]||.08;
  self.postMessage({type:"UPDATE",incidentId:incident.id,progress:Math.min(100,(incident.progress||0)+growth*10),note:"Simulation tick calculated."});
 }
};