export const css = `
#arcade{position:fixed;inset:0 0 var(--strip) 0;z-index:6;pointer-events:none;font-size:15px}
#arcade button{font:inherit;font-weight:800;color:var(--cream);background:#4a3563;border:0;border-radius:10px;padding:9px 14px;min-height:42px;cursor:pointer;box-shadow:0 3px 0 #0006;transition:transform .08s,filter .12s}
#arcade button:hover{filter:brightness(1.16)}#arcade button:active{transform:translateY(2px);box-shadow:0 1px 0 #0006}
#arcade button:focus-visible{outline:3px solid var(--mint);outline-offset:2px}
#arcade :is(#arcade-panel,#arcade-invite) button:focus-visible{outline-color:#7d1532}
#arcade .hot{background:var(--gold);color:#2a1a12}#arcade .big{width:100%;font-size:19px;padding:13px;margin-top:12px}
#arcade .x{background:#0005;box-shadow:none}
#arcade-touch{position:absolute;inset:0;touch-action:none}.gaming #arcade-touch{pointer-events:auto}
#arcade-hud{position:absolute;inset:0;pointer-events:none}
.gaming #game>header,.gaming #mini,.gaming #hint,.gaming #quest,.gaming #event,.gaming #touch,.gaming #speed,.gaming #map-provider{display:none!important}
/* The credit and disclaimer strip stays; the match sits above it. */
.gaming #game{z-index:7;pointer-events:none;height:calc(100% - var(--strip))}.gaming #comms,.gaming #chatbox{pointer-events:auto}
.clean #arcade-seats,.clean #arcade-hud,.clean #arcade-cheers,.clean #comms,.clean #feed,.clean #arcade-count{opacity:0!important;pointer-events:none!important}
#arcade-seats{position:absolute;top:max(10px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:6px;align-items:center;max-width:96vw}
#arcade-seats>div{display:flex;align-items:center;gap:7px;padding:5px 11px 5px 5px;border-radius:999px;background:#17101fd9;border:2px solid transparent;min-width:0}
#arcade-seats b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:120px}
#arcade-seats strong{color:var(--gold);font-variant-numeric:tabular-nums}
#arcade-seats .turn{border-color:var(--gold)}#arcade-seats .talk .face{box-shadow:0 0 0 3px var(--mint)}
#arcade-seats .x{pointer-events:auto;min-height:36px;width:36px;padding:0;background:#17101fd9;border-radius:50%}
#arcade .face{flex:none;width:28px;height:28px;border-radius:50%;background:var(--c,#4a3563);display:grid;place-items:center;font-style:normal;font-weight:900;color:#fff;text-shadow:0 1px 2px #000a}
#arcade-count{position:absolute;top:62px;left:50%;transform:translateX(-50%);font-size:30px;font-weight:900;text-shadow:0 2px 6px #000}
#arcade-cheers{position:absolute;right:max(10px,env(safe-area-inset-right));top:50%;transform:translateY(-50%);display:none;flex-direction:column;gap:5px}
.gaming #arcade-cheers{display:flex}#arcade-cheers button{pointer-events:auto;width:42px;padding:0;font-size:20px;background:#17101fb8;box-shadow:none}
#arcade-float{position:absolute;inset:0;overflow:hidden}
#arcade-float span{position:absolute;bottom:12%;font-size:44px;animation:arcade-rise 2.2s cubic-bezier(.2,.7,.3,1) forwards}
@keyframes arcade-rise{0%{transform:scale(.3)}15%{transform:translateY(-6vh) scale(1.25) rotate(var(--tilt))}100%{transform:translateY(-62vh) rotate(calc(var(--tilt)*-1));opacity:0}}
#arcade-panel{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,94vw);max-height:88dvh;overflow:auto;pointer-events:auto;background:#1b1328f2;border-radius:18px;padding:20px;box-shadow:0 24px 80px #000a}
#arcade-panel.pick{width:min(900px,95vw)}
#arcade-panel.lobby{left:max(18px,env(safe-area-inset-left));transform:translateY(-50%)}
#arcade-panel.done{top:auto;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);animation:arcade-up .45s cubic-bezier(.2,1.2,.4,1)}
@keyframes arcade-up{from{transform:translate(-50%,40%);opacity:0}}
#arcade-panel header{position:static;display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0 0 12px;padding:0}
#arcade-panel h2{margin:0;font-size:27px;line-height:1.1;color:var(--cream)}#arcade-panel p{margin:4px 0}
#arcade .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}#arcade .row button{flex:1}
#arcade .cards{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
#arcade .cards article{background:#2b1f3d;border-radius:14px;overflow:hidden;padding:0 14px 14px;display:flex;flex-direction:column}
#arcade .cards .art{margin:0 -14px 12px;height:130px;background:var(--tint)}#arcade .cards svg{width:100%;height:100%;display:block}
#arcade .cards h3{margin:0;font-size:20px}#arcade .cards p{color:var(--muted);flex:1}
#arcade .live{list-style:none;margin:0 0 14px;padding:0}#arcade .live li,#arcade .guest{display:flex;align-items:center;gap:10px;padding:7px 0}#arcade .live span,#arcade .guest span{color:var(--muted)}#arcade .live button,#arcade .guest button{margin-left:auto}
#arcade .seats,#arcade .places{list-style:none;margin:12px 0;padding:0;display:grid;gap:7px}
#arcade .seats li,#arcade .places li{display:flex;align-items:center;gap:10px;background:#2b1f3d;border-radius:11px;padding:8px 12px}
#arcade .seats span,#arcade .places span{margin-left:auto;color:var(--muted);text-align:right}#arcade .seats .empty{opacity:.5}
#arcade .places em{font-style:normal;color:var(--gold);white-space:nowrap}#arcade .places .won{background:#5a3f14}#arcade .places .me b{text-decoration:underline;text-underline-offset:3px}
#arcade .opt{display:flex;gap:6px;align-items:center;margin-top:8px}#arcade .opt span{margin-right:auto}#arcade .opt .on{background:var(--mint);color:#10291f}
#arcade .fine,#arcade .rule,#arcade .wait{color:var(--muted)}#arcade .verdict{text-align:center}#arcade .verdict h2{font-size:32px;color:var(--gold)}#arcade .verdict small{color:var(--muted)}
#arcade-invite{position:absolute;top:84px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;background:#1b1328f5;border-radius:14px;padding:10px 12px 10px 18px;pointer-events:auto;box-shadow:0 12px 40px #0009;width:max-content;max-width:94vw}
/* The same cream cards as the rest of the game. Whatever floats over a match stays dark wine. */
#arcade-panel,#arcade-invite{--cream:#4a1024;--muted:#76505a;color:#4a1024;background:#fff6e6;border-radius:28px;box-shadow:0 8px 0 #d9b98c,0 28px 70px #1c081480;scrollbar-color:#dcc3a2 transparent}
#arcade-invite{border-radius:22px}#arcade-panel h2{color:#7d1532;font-weight:800}
#arcade :is(#arcade-panel,#arcade-invite) button{background:#f3e2c9;color:#5a1630;border-radius:999px;font-weight:700;box-shadow:0 3px 0 #dcc3a2}
#arcade :is(#arcade-panel,#arcade-invite) .hot{background:#ffc02e;color:#4a0d22;box-shadow:0 4px 0 #d98a16}
#arcade #arcade-panel .x{width:40px;min-height:40px;padding:0;background:#7d1532;color:#fff6e2;box-shadow:none}#arcade #arcade-panel .opt .on{background:#7d1532;color:#fff6e2}
#arcade .cards article,#arcade .seats li,#arcade .places li{background:#fffbf2;border:2px solid #f0dcbc;border-radius:18px}#arcade .cards .art{margin:0 -14px 12px}
#arcade .places li b,#arcade .seats li b{color:#3b2140}#arcade .places .won{background:#ffe7ac;border-color:#ffc02e}#arcade .places em,#arcade .verdict h2{color:#9c2342}
#arcade-seats>div,#arcade-seats .x{background:#351327e0}#arcade-cheers button{background:#351327c4}
@media(max-width:760px){#arcade .cards{grid-template-columns:1fr}#arcade .cards article{display:grid;grid-template-columns:96px 1fr;column-gap:12px;padding:0 12px 12px 0}#arcade .cards .art{grid-row:1/4;margin:0;height:100%}#arcade .cards h3{margin-top:10px}#arcade-panel.lobby{left:50%;top:auto;bottom:calc(64px + env(safe-area-inset-bottom));transform:translateX(-50%);max-height:58dvh}#arcade-seats small{display:none}#arcade-seats{gap:4px;width:max-content;max-width:98vw}#arcade-seats>div{gap:5px;padding-right:8px}#arcade-seats b{max-width:25vw;white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;font-size:12px;line-height:1.1;text-align:left}#arcade-seats:has(>div:nth-child(3))>div{flex-direction:column;justify-content:center;gap:0;padding:2px 5px;border-radius:14px}#arcade-seats:has(>div:nth-child(3)) .face{display:none}#arcade-seats:has(>div:nth-child(3)) b{font-size:11px;text-align:center;max-width:100%}#arcade-seats:has(>div:nth-child(3)) strong{font-size:12px;line-height:1.1}}@media(max-width:360px){#arcade-seats b{font-size:11px}#arcade-seats .face{width:22px;height:22px}#arcade-seats>div{gap:4px}#arcade-cheers button{width:38px;min-height:38px}#arcade-panel.done{max-height:56dvh}}
@media(max-width:1360px){#arcade-panel.done{bottom:calc(82px + env(safe-area-inset-bottom));max-height:62dvh}}
@media(max-width:760px) and (orientation:portrait){#arcade:has(#arcade-panel.done) #arcade-cheers{flex-direction:row;top:150px;right:50%;transform:translateX(50%)}}
@media(max-width:760px) and (max-height:760px) and (orientation:portrait){#arcade:has(#arcade-panel.done) #arcade-cheers{top:108px}}
@media(max-width:760px){#arcade-count{top:118px}}
@media(prefers-reduced-motion:reduce){#arcade-float span,#arcade-panel.done{animation-duration:.01s}}
/* On phones the social buttons drop to the corner, clear of the aiming bars and pose keys. */
@media(max-width:760px),(max-height:520px){.gaming #comms{bottom:8px}.gaming #campus{display:none}}
@media(max-height:520px) and (orientation:landscape){
.gaming #comms{left:8px;right:auto;transform:none}
#arcade #arcade-panel.done{top:8px;bottom:auto;max-height:calc(100% - 64px);padding:8px 16px}
#arcade #arcade-panel.done .verdict h2{font-size:21px}#arcade #arcade-panel.done .verdict p{margin:0}
#arcade #arcade-panel.done .places{margin:5px 0;gap:4px}#arcade #arcade-panel.done .places li{padding:2px 10px}
#arcade #arcade-panel.done .big{margin-top:6px;padding:8px;font-size:16px}
}
@media(pointer:coarse){#arcade button,#arcade #arcade-panel .x,#arcade #arcade-seats .x,#arcade #arcade-cheers button{min-width:44px;min-height:44px}.gaming:not(:has(.pool:not([hidden]))) #comms button{min-width:44px;min-height:44px}}
`
