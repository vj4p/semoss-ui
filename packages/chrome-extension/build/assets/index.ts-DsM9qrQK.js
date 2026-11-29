import{s as c,c as x}from"./rpc-D4-DrM7L.js";import{g as l}from"./error-X6V3YW5G.js";const T=500,d=50,I=1e3;async function s(e,r,t){return chrome.debugger.sendCommand({tabId:e},r,t)}async function y(e,r){const t=globalThis.__elementMapping||{},n=t[r.toString()];if(!n){console.warn(`No unique ID found for element ${r}. Mapping:`,t);const w=Object.keys(t).join(", ");throw new Error(`Could not find unique ID for element ${r}. The DOM may have changed since extraction. Available element IDs: ${w}`)}const o=await s(e,"DOM.getDocument"),a=`[data-workshop-node-id="${n}"]`,f=(await s(e,"DOM.querySelector",{nodeId:o.root.nodeId,selector:a})).nodeId;if(!f)throw new Error(`Could not find element with unique ID "${n}". The element may have been removed from the page.`);const m=(await s(e,"DOM.resolveNode",{nodeId:f})).object.objectId;if(!m)throw new Error(`Could not resolve object for element ${r}`);return m}async function E(e,r){await s(e,"Runtime.callFunctionOn",{objectId:r,functionDeclaration:`
    function() {
      this.scrollIntoView({
        block: 'center',
        inline: 'center',
        behavior: 'smooth'
      });
    }
  `}),await c(I)}async function b(e,r,t=3){for(let n=0;n<t;n++)try{const{model:o}=await s(e,"DOM.getBoxModel",{objectId:r});if(!o||!o.border)throw new Error("Element has no box model (may be hidden or not rendered)");const[a,u,f,v,m,w,q,F]=o.border,_=(a+m)/2,C=(u+w)/2;return{x:_,y:C}}catch(o){if(n<t-1)console.warn(`Failed to get box model (attempt ${n+1}/${t}), retrying in 500ms...`,l(o)),await c(500);else throw new Error(`Could not compute box model after ${t} attempts. Element may be hidden, removed, or still loading. Original error: ${l(o)}`)}throw new Error("Could not get element coordinates")}async function p(e,r,t,n=1){try{await x("ripple",[r,t],1)}catch(o){console.warn("Could not show ripple effect:",o)}await s(e,"Input.dispatchMouseEvent",{type:"mousePressed",x:r,y:t,button:"left",clickCount:n}),await s(e,"Input.dispatchMouseEvent",{type:"mouseReleased",x:r,y:t,button:"left",clickCount:n}),await c(T)}async function O(e,r,t){await p(e,r,t,3)}async function D(e,r){for(const t of r)await s(e,"Input.dispatchKeyEvent",{type:"keyDown",text:t}),await c(d/2),await s(e,"Input.dispatchKeyEvent",{type:"keyUp",text:t}),await c(d/2)}async function k(e){await s(e,"Runtime.evaluate",{expression:`
    if (document.activeElement) {
      document.activeElement.blur();
    }
  `})}async function M(e,r){const t=await y(e,r);await E(e,t);const{x:n,y:o}=await b(e,t);await p(e,n,o)}async function N(e,r,t){console.log(`Enhanced setValue on element ${r}: "${t}"`);const n=await y(e,r);await E(e,n);const{x:o,y:a}=await b(e,n);await O(e,o,a),await c(100),await D(e,t),await c(100),await k(e),console.log(`✓ Set value for element ${r}`)}const h=new Set;chrome.action.onClicked.addListener(e=>{e.id&&chrome.sidePanel.open({tabId:e.id}).catch(()=>{})});chrome.debugger.onDetach.addListener((e,r)=>{e.tabId&&h.delete(e.tabId)});chrome.runtime.onMessage.addListener((e,r,t)=>{if(r.tab&&(e.type==="SMSS_EXEC_PLAYWRIGHT_SCRIPT"||e.type==="SMSS_EXEC_GOOGLE_RECORDER_SCRIPT"||e.type==="PLAYGROUND_CHAT_RESPONSE"||e.type==="PLAYGROUND_CHAT_SUBMIT"))return chrome.runtime.sendMessage(e).then(()=>{}).catch(()=>{}),t({success:!0}),!0;if(!r.tab&&e.type==="SCRIPT_EXECUTION_COMPLETE")return chrome.tabs.query({},n=>{n.forEach(o=>{o.id&&chrome.tabs.sendMessage(o.id,e).then(()=>{}).catch(()=>{})})}),t({success:!0}),!0;if(!r.tab&&(e.type==="SMSS_EXTENSION_PANEL_OPENED"||e.type==="SMSS_EXTENSION_PANEL_CLOSED"))return chrome.tabs.query({},n=>{n.forEach(o=>{o.id&&chrome.tabs.sendMessage(o.id,e).then(()=>{}).catch(()=>{})})}),t({success:!0}),!0;if(r.tab&&e.type==="SMSS_EXTENSION_PING")return chrome.runtime.sendMessage(e).then(()=>{}).catch(()=>{}),t({success:!0}),!0;if(!r.tab&&e.type==="SMSS_EXTENSION_PONG")return chrome.tabs.query({},n=>{n.forEach(o=>{o.id&&chrome.tabs.sendMessage(o.id,e).then(()=>{}).catch(()=>{})})}),t({success:!0}),!0;if(!r.tab&&(e.type==="START_FIELD_MONITORING"||e.type==="STOP_FIELD_MONITORING"))return e.tabId?chrome.tabs.sendMessage(e.tabId,e).then(n=>{t(n)}).catch(n=>{const o=n.message&&(n.message.includes("back/forward cache")||n.message.includes("message channel is closed"));t(o?{success:!1,error:"Tab in back/forward cache"}:{success:!1,error:n.message})}):t({success:!1,error:"No tabId provided"}),!0;if(r.tab&&e.type==="FIELD_INPUT_DETECTED")return chrome.runtime.sendMessage(e).then(()=>{}).catch(()=>{}),t({success:!0}),!0;switch(e.type){case"GET_CURRENT_TAB":return chrome.tabs.query({active:!0,currentWindow:!0},n=>{t({tabId:n[0]?.id})}),!0;case"ATTACH_DEBUGGER":return S(e.tabId).then(()=>t({success:!0})).catch(n=>t({success:!1,error:n.message})),!0;case"DETACH_DEBUGGER":return B(e.tabId).then(()=>t({success:!0})).catch(n=>t({success:!1,error:n.message})),!0;case"EXECUTE_ACTION":return e.elementMapping&&(globalThis.__elementMapping=e.elementMapping),L(e.tabId,e.action,e.payload).then(n=>t({success:!0,result:n})).catch(n=>t({success:!1,error:n.message})),!0;case"EXECUTE_SCRIPT_ACTION":return P(e.tabId,e.action,e.payload).then(n=>t({success:!0,result:n})).catch(n=>t({success:!1,error:n.message})),!0;case"HIGHLIGHT_FIELD":return R(e.tabId,e.selector).then(()=>t({success:!0})).catch(n=>t({success:!1,error:n.message})),!0;case"REMOVE_HIGHLIGHT":return A(e.tabId,e.selector).then(()=>t({success:!0})).catch(n=>t({success:!1,error:n.message})),!0;case"UPDATE_FIELD_VALUE":return chrome.tabs.sendMessage(e.tabId,{type:"UPDATE_FIELD_VALUE",selector:e.selector,value:e.value}).then(n=>t(n)).catch(n=>t({success:!1,error:n.message||"Failed to update field"})),!0}});async function S(e){if(!h.has(e))return new Promise((r,t)=>{chrome.debugger.attach({tabId:e},"1.3",()=>{chrome.runtime.lastError?t(new Error(chrome.runtime.lastError.message)):(h.add(e),r())})})}async function B(e){return new Promise((r,t)=>{chrome.debugger.detach({tabId:e},()=>{chrome.runtime.lastError?t(new Error(chrome.runtime.lastError.message)):(h.delete(e),r())})})}async function L(e,r,t){try{await i(e,"DOM.enable"),await i(e,"Runtime.enable")}catch{}switch(r){case"click":if(typeof t.elementId!="number")throw new Error("elementId must be a number");return await M(e,t.elementId);case"setValue":if(typeof t.elementId!="number")throw new Error("elementId must be a number");if(typeof t.value!="string")throw new Error("value must be a string");return await N(e,t.elementId,t.value);case"wait":if(typeof t.ms!="number")throw new Error("ms must be a number");return await c(t.ms);default:throw new Error(`Unknown action: ${r}`)}}async function i(e,r,t){return new Promise((n,o)=>{chrome.debugger.sendCommand({tabId:e},r,t,a=>{chrome.runtime.lastError?o(new Error(chrome.runtime.lastError.message)):n(a)})})}async function R(e,r){let n;for(let o=1;o<=5;o++){try{const a=await i(e,"Runtime.evaluate",{expression:`
				(function() {
					const element = document.querySelector(${JSON.stringify(r)});
					if (!element) {
						return { success: false, error: 'Element not found' };
					}
					
					// Store original styles
					if (!element.dataset.originalBorder) {
						element.dataset.originalBorder = element.style.border || '';
						element.dataset.originalBoxShadow = element.style.boxShadow || '';
						element.dataset.originalBackgroundColor = element.style.backgroundColor || '';
					}
					
					// Apply highlight styles - subtle and professional
					element.style.border = '2px solid #667eea';
					element.style.boxShadow = '0 0 12px 0 rgba(102, 126, 234, 0.25), 0 4px 8px -2px rgba(102, 126, 234, 0.15)';
					element.style.backgroundColor = 'rgba(102, 126, 234, 0.03)';
					element.style.transition = 'all 0.2s ease-in-out';
					
					// Scroll into view
					element.scrollIntoView({ behavior: 'smooth', block: 'center' });
					
					return { success: true };
				})()
			`,returnByValue:!0});if(a?.result?.value?.success){await c(300);return}n=a?.result?.value?.error||"Unknown error"}catch(a){n=l(a,"Unknown error")}if(o<5){const a=o<=2?800:500;await c(a)}}}async function A(e,r){try{await i(e,"Runtime.evaluate",{expression:`
				(function() {
					const element = document.querySelector(${JSON.stringify(r)});
					if (!element) {
						return { success: false };
					}
					
					// Restore original styles
					if (element.dataset.originalBorder !== undefined) {
						element.style.border = element.dataset.originalBorder;
						element.style.boxShadow = element.dataset.originalBoxShadow;
						element.style.backgroundColor = element.dataset.originalBackgroundColor;
						
						// Clean up data attributes
						delete element.dataset.originalBorder;
						delete element.dataset.originalBoxShadow;
						delete element.dataset.originalBackgroundColor;
					}
					
					return { success: true };
				})()
			`,returnByValue:!0})}catch{}}async function P(e,r,t){await S(e);try{await i(e,"DOM.enable"),await i(e,"Runtime.enable")}catch{}switch(r){case"checkElementReady":return await $(e,t.selector);case"clickBySelector":return await U(e,t.selector);case"clickByCoords":return await g(e,t.x,t.y);case"typeBySelector":return await G(e,t.selector,t.value);case"typeByCoords":return await V(e,t.x,t.y,t.value);default:throw new Error(`Unknown script action: ${r}`)}}async function $(e,r){try{return{isReady:(await i(e,"Runtime.evaluate",{expression:`
				(function() {
					const element = document.querySelector(${JSON.stringify(r)});
					return { exists: !!element };
				})()
			`,returnByValue:!0}))?.result?.value?.exists||!1}}catch{return{isReady:!1}}}async function U(e,r){let n;for(let o=1;o<=3;o++){try{const a=await i(e,"Runtime.evaluate",{expression:`
					(function() {
						const element = document.querySelector(${JSON.stringify(r)});
						if (!element) {
							return { success: false, error: 'Element not found' };
						}
						
						// Scroll into view
						element.scrollIntoView({ behavior: 'auto', block: 'center' });
						
						// Click the element
						element.click();
						
						return { success: true };
					})()
				`,returnByValue:!0,awaitPromise:!1});if(a?.result?.value?.success){await c(150);return}n=a?.result?.value?.error||"Unknown error"}catch(a){n=l(a,"Unknown error")}o<3&&await c(1500)}throw new Error(`Failed to click element with selector "${r}" after 3 attempts. Last error: ${n}`)}async function g(e,r,t){await i(e,"Input.dispatchMouseEvent",{type:"mousePressed",x:r,y:t,button:"left",clickCount:1}),await i(e,"Input.dispatchMouseEvent",{type:"mouseReleased",x:r,y:t,button:"left",clickCount:1})}async function G(e,r,t){let o;for(let a=1;a<=3;a++){try{const u=await i(e,"Runtime.evaluate",{expression:`
					(function() {
						const element = document.querySelector(${JSON.stringify(r)});
						if (!element) {
							return { success: false, error: 'Element not found' };
						}
						
						// Scroll into view
						element.scrollIntoView({ behavior: 'auto', block: 'center' });
						
						// Focus the element
						element.focus();
						
						// Clear existing value
						element.value = '';
						
						// Set new value
						element.value = ${JSON.stringify(t)};
						
						// Create and dispatch native setter for React/Vue compatibility
						const descriptor = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
						if (descriptor && descriptor.set) {
							descriptor.set.call(element, ${JSON.stringify(t)});
						}
						
						// Trigger all necessary events
						element.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
						element.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
						element.dispatchEvent(new Event('blur', { bubbles: true }));
						
						return { success: true };
					})()
				`,returnByValue:!0});if(u?.result?.value?.success){await c(200);return}o=u?.result?.value?.error||"Unknown error"}catch(u){o=l(u,"Unknown error")}a<3&&await c(1500)}throw new Error(`Failed to type into element with selector "${r}" after 3 attempts. Last error: ${o}`)}async function V(e,r,t,n){await g(e,r,t),await c(200);for(const o of n)await i(e,"Input.dispatchKeyEvent",{type:"keyDown",text:o}),await i(e,"Input.dispatchKeyEvent",{type:"keyUp",text:o}),await c(50)}
//# sourceMappingURL=index.ts-DsM9qrQK.js.map
