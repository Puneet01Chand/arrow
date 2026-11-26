import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
const require=createRequire(import.meta.url),ts=require('typescript');
export async function settle(){for(let i=0;i<40;i++)await Promise.resolve();}
export function nodes(tree,predicate){
 if(Array.isArray(tree))return tree.flatMap(node=>nodes(node,predicate));
 if(!tree||typeof tree!=='object')return [];
 return [...(predicate(tree)?[tree]:[]),...nodes(tree.props?.children,predicate)];
}
export function textOf(tree){if(Array.isArray(tree))return tree.map(textOf).join('');if(tree==null||typeof tree==='boolean')return '';return typeof tree==='object'?textOf(tree.props?.children):String(tree);}
// Pure data modules (no imports) load as-is rather than needing a stub in every test.
function loadData(path){const sandbox={exports:{}};runInNewContext(ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,sandbox);return sandbox.exports;}
export function renderComponent(path,name,initialProps,{modules={},globals={}}={}){
 let props=initialProps,cursor=0,queued=false,tree;const slots=[];
 function schedule(){if(!queued){queued=true;queueMicrotask(()=>{queued=false;render();});}}
 const react={
  useState(initial){const index=cursor++;if(!slots[index])slots[index]={value:typeof initial==='function'?initial():initial};return [slots[index].value,next=>{next=typeof next==='function'?next(slots[index].value):next;if(!Object.is(next,slots[index].value)){slots[index].value=next;schedule();}}];},
  useRef(initial){const index=cursor++;return slots[index]??(slots[index]={current:initial});},
  useId(){return `test-${cursor++}`;},
  useEffect(effect,deps){const index=cursor++,prior=slots[index];if(!prior||!deps||deps.some((value,i)=>!Object.is(value,prior.deps[i]))){prior?.cleanup?.();const slot=slots[index]={deps};queueMicrotask(()=>{slot.cleanup=effect();});}},
  useSyncExternalStore(_subscribe,get){cursor++;return get();},
 };
 const sandbox={exports:{},AbortController,URL,...globals,require(key){if(key==='react')return react;if(key==='react/jsx-runtime')return {jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})};if(key==='lucide-react')return new Proxy({},{get:(_target,name)=>String(name)});if(key.endsWith('.css'))return {};if(key in modules)return modules[key];if(key==='@/data/brand')return loadData('src/data/brand.ts');throw new Error(`Missing test module: ${key}`);}};
 const compiled=ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 runInNewContext(compiled,sandbox);
 function render(){cursor=0;tree=sandbox.exports[name](props);}
 render();return {get tree(){return tree;},update(next){props={...props,...next};render();},unmount(){for(const slot of slots)slot?.cleanup?.();}};
}
