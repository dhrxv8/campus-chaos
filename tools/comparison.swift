// Run with swift tools/comparison.swift from the project root on macOS.
// This sheet scales intact game frames. Full-size captures and timings stay alongside it.
import AppKit
import Foundation

let root = URL(fileURLWithPath: "test-results", isDirectory: true)
let W=2032, H=3156, width=976, height=549
let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: W, pixelsHigh: H,
    bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
    colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
let ctx = NSGraphicsContext(bitmapImageRep: bitmap)!
NSGraphicsContext.current = ctx
ctx.imageInterpolation = .high
let cream=NSColor(srgbRed:0.97,green:0.96,blue:0.92,alpha:1)
let gold=NSColor(srgbRed:1,green:0.78,blue:0.26,alpha:1)
let ash=NSColor(srgbRed:0.75,green:0.79,blue:0.83,alpha:1)
func rect(_ x:Int,_ y:Int,_ w:Int,_ h:Int) -> NSRect {
    NSRect(x:x,y:H-y-h,width:w,height:h)
}
func text(_ string:String,_ x:Int,_ y:Int,_ size:CGFloat,_ color:NSColor,_ weight:NSFont.Weight){
    let font=NSFont.systemFont(ofSize:size,weight:weight)
    (string as NSString).draw(at: NSPoint(x:CGFloat(x), y:CGFloat(H-y)-size*1.2),
        withAttributes:[.font:font,.foregroundColor:color])
}
NSColor(srgbRed:0.064,green:0.074,blue:0.099,alpha:1).setFill()
rect(0,0,W,H).fill()
gold.setFill()
rect(30,29,8,54).fill()
text("Campus Chaos",58,21,53,cream,.heavy)
text("TEMPE    /    FOUR-LOCATION PLAYTEST",1172,40,29,gold,.bold)
text("BEFORE",31,110,23,ash,.bold)
text("AFTER    /    HIGH",1025,110,23,gold,.bold)
let rows=[("palm","Palm Walk"),("main","Old Main"),("hayden","Hayden Library"),("mu","Memorial Union"),("walk","Palm Walk   /   Sprint")]
struct Timing:Decodable {let fps:Double; let width:Int; let height:Int}
for (index,row) in rows.enumerated(){
 let y=147+index*596
 for (col,run) in ["before","high"].enumerated(){
   let x=col==0 ? 30:1025
   let base=root.appendingPathComponent(run+"-"+row.0)
   let image=NSImage(contentsOf:base.appendingPathExtension("jpg"))!
   let data=try Data(contentsOf:base.appendingPathExtension("json"))
   let t=try JSONDecoder().decode(Timing.self,from:data)
   precondition(t.width==1920 && t.height==1080)
   image.draw(in:rect(x,y+36,width,height))
   text(row.1,x,y,23,cream,.semibold)
   let rate=String(format:"%.1f fps",t.fps)
   text(rate,x+847,y,23,col==0 ? ash:gold,.medium)
 }
}
text("Chrome   /   MacBook Air M2   /   1920 × 1080   /   3.6 seconds per scene after warm-up",30,3122,20,ash,.regular)
let jpg=bitmap.representation(using:.jpeg,properties:[.compressionFactor:0.94])!
try jpg.write(to:root.appendingPathComponent("Campus-Chaos-Comparison.jpg"))
