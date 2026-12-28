import{k as c,n as l,o as u,q as d,u as g,v as p,w as k,x as w,y as S,z as m,_ as h}from"./index-uPhfyDIO.js";async function _(){const{createSimulationRenderPipeline:e}=await h(()=>import("./pipeline-23BZ6zh9.js"),__vite__mapDeps([0,1,2]));return e()}async function R(){var t;const e=c();try{u(l.svg),d({counter:0}),g();const n=await _(),s=n.createScene(e),i=p();n.bindScene(s,i);const{tick:o,internalTicker:r}=n.createTicker(s,i);k({tick:o,internalTicker:r}),i.on("tick.render",null),i.on("tick.render",r),w(),r();const a=(t=e.workbench)==null?void 0:t.getLatestRun();a?S(a):m()}catch(n){console.error("Error during reinit:",n),e.callbacks.acknowledgeLonging("Error during reinit")}}export{R as reinit};
//# sourceMappingURL=reinit-8G8KVwNI.js.map
function __vite__mapDeps(indexes) {
  if (!__vite__mapDeps.viteFileDeps) {
    __vite__mapDeps.viteFileDeps = ["assets/pipeline-23BZ6zh9.js","assets/index-uPhfyDIO.js","assets/index-l1iFoqdG.css"]
  }
  return indexes.map((i) => __vite__mapDeps.viteFileDeps[i])
}