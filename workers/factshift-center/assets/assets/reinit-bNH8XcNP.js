import{k as c,n as l,o as u,q as d,u as g,v as p,w as k,x as w,y as S,_ as m}from"./index-NFPUN128.js";async function h(){const{createSimulationRenderPipeline:e}=await m(()=>import("./pipeline-OfMUdvxd.js"),__vite__mapDeps([0,1,2]));return e()}async function P(){var t;const e=c();try{u(l.svg),d({counter:0});const n=await h(),a=n.createScene(e),i=g();n.bindScene(a,i);const{tick:o,internalTicker:r}=n.createTicker(a,i);p({tick:o,internalTicker:r}),i.on("tick.render",null),i.on("tick.render",r),k(),r();const s=(t=e.workbench)==null?void 0:t.getLatestRun();s?w(s):S()}catch(n){console.error("Error during reinit:",n),e.callbacks.acknowledgeLonging("Error during reinit")}}export{P as reinit};
//# sourceMappingURL=reinit-bNH8XcNP.js.map
function __vite__mapDeps(indexes) {
  if (!__vite__mapDeps.viteFileDeps) {
    __vite__mapDeps.viteFileDeps = ["assets/pipeline-OfMUdvxd.js","assets/index-NFPUN128.js","assets/index-0Uethiei.css"]
  }
  return indexes.map((i) => __vite__mapDeps.viteFileDeps[i])
}