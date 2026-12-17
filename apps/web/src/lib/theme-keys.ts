export const KEYS = { theme: "sf-theme", text: "sf-text", motion: "sf-motion" } as const;

/** Se ejecuta antes de pintar para que el tema no parpadee al cargar. */
export const THEME_SCRIPT = `try{var d=document.documentElement,t=localStorage.getItem("${KEYS.theme}")||"claro";if(t==="auto")t=matchMedia("(prefers-color-scheme: dark)").matches?"medianoche":"claro";d.dataset.theme=t;if(localStorage.getItem("${KEYS.text}")==="large")d.dataset.text="large";if(localStorage.getItem("${KEYS.motion}")==="reduced")d.dataset.motion="reduced"}catch(e){}`;
