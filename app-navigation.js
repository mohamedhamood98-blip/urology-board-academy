/* Map Android/PWA browser Back to the current view's existing in-app Back action. */
"use strict";
let appBackAction=null,appBackBusy=false;
const APP_BACK_KEY="uroexpert_app_back";
function armAppBack(){
 if(typeof window==="undefined"||!window.history||typeof window.history.pushState!=="function")return;
 try{if(window.history.state?.[APP_BACK_KEY]!==true)window.history.pushState({...window.history.state,[APP_BACK_KEY]:true},"")}catch(_){}
}
function registerAppBack(action){
 appBackAction=typeof action==="function"?action:null;if(appBackAction)armAppBack();
}
function handleAppBack(){
 const modal=document.querySelector?.("dialog[open]");
 const menu=document.getElementById("appMenu");
 if(modal&&typeof modal.close==="function"){armAppBack();modal.close();return}
 if(menu?.classList.contains("open")){armAppBack();closeAppMenu();return}
 if(!appBackAction)return; // At Home, normal browser/device exit remains available.
 armAppBack();
 if(appBackBusy)return;appBackBusy=true;
 const callback=appBackAction;
 try{Promise.resolve(callback()).catch(console.error).finally(()=>{appBackBusy=false})}catch(error){appBackBusy=false;console.error(error)}
}
if(typeof window!=="undefined"&&typeof window.addEventListener==="function")window.addEventListener("popstate",handleAppBack);
