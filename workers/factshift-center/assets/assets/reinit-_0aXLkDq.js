import{k as c,n as l,o as u,q as d,u as g,v as p,w as k,x as w,y as S,_ as m}from"./index-ZhCtpVv8.js";async function h(){const{createSimulationRenderPipeline:e}=await m(()=>import("./pipeline-5__5aokw.js"),__vite__mapDeps([0,1,2]));return e()}async function P(){var r;const e=c();try{u(l.svg),d({counter:0});const n=await h(),t=n.createScene(e),i=g();n.bindScene(t,i),p();const{tick:o,internalTicker:a}=n.createTicker(t,i);k({tick:o,internalTicker:a}),i.on("tick.render",null),i.on("tick.render",a);const s=(r=e.workbench)==null?void 0:r.getLatestRun();s?w(s):S()}catch(n){console.error("Error during reinit:",n),e.callbacks.acknowledgeLonging("Error during reinit")}}export{P as reinit};
//# sourceMappingURL=reinit-_0aXLkDq.js.map
function __vite__mapDeps(indexes) {
  if (!__vite__mapDeps.viteFileDeps) {
    __vite__mapDeps.viteFileDeps = ["assets/pipeline-5__5aokw.js","assets/index-ZhCtpVv8.js","assets/index-3AKZjxkt.css"]
  }
  return indexes.map((i) => __vite__mapDeps.viteFileDeps[i])
}