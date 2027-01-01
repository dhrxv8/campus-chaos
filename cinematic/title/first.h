// The camera runs continuously within each shot. All graphic cues use the
// absolute beat, so changing the lead-in doesn't compound frame rounding.
static void firstPeriod(int f) {
  auto beat=[](int n){return int(lround(n*24.*60/146));};
  if(f>=beat(104)) {
    fadeLayer(ease(beat(118)-10,beat(118)-1,f));
    return;
  }
  const auto goldInk=color(0xffcb47), paper=color(0xfff8e9);
  // 2.07:1 matte, with map attribution off the picture.
  box(0,0,W,76,color(0x060508)); box(0,H-76,W,76,color(0x060508));
  label("© OpenStreetMap contributors",72,H-27,demi,16,.1,color(0xb0aaad));
  label("GAME ENGINE CINEMATIC",W-314,H-27,demi,16,1.7,color(0xb0aaad));
  auto caption=[&](int a,int b,const char *small,const char *big,double y) {
    if(f<beat(a)||f>=beat(b))return;
    int age=f-beat(a);
    double p=1-pow(1-clamp(age/6.,0.,1.),3);
    CGContextSaveGState(ctx);
    softShade(169,y-44,807,314,color(0x120916,.75));
    CGContextSetAlpha(ctx,.5+.5*p);
    CGContextTranslateCTM(ctx,119-68*(1-p),y);
    label(small,4,-119,boldText,29,3.5,goldInk,false,true);
    double sz=min(124.,805.*124./measure(big,heavy,124,-2));
    label(big,0,0,heavy,sz,-2,paper,false,true);
    box(5,27,104*p,6,goldInk);
    CGContextRestoreGState(ctx);
  };
  caption(0,5,"TEMPE, ARIZONA","7:59 AM",851);
  caption(5,13,"FIRST DAY OF CLASS","MAKE YOUR 8 AM",851);
  if(f>=beat(30)&&f<beat(34))gag({beat(30),beat(34),"sign","WALK ONLY ZONE"},f);
  if(f>=beat(34)&&f<beat(36))memeText("faculty",960,914,61,paper);
  caption(54,58,"4.0 GPA","0 HOURS OF SLEEP",638);
  caption(58,61,"KNOWS A GUY","IT’S HIS DAD",638);
  caption(61,64,"315 BENCH","0.8 GPA",638);
  caption(64,67,"YOU MADE EYE CONTACT","YOU’RE TREASURER",638);
  caption(67,70,"MOONWALK GUY","MINOR IN REVERSE",638);
  if(f>=beat(70)&&f<beat(74))memeText("+200 AURA",960,898,64,goldInk);
  if(f>=beat(75)&&f<beat(78))memeText("−201 AURA",960,259,72,color(0xff7278));
  caption(90,94,"TEMPE, ARIZONA","8:01 PM",842);
  if(f>=beat(94)&&f<beat(99))memeText("bro where’s the lecture?",960,911,64,paper);
  if(f>=beat(99)&&f<beat(104))memeText("it’s on Zoom.",960,911,76,goldInk);
  if(f<7)fadeLayer(1-ease(0,7,f));
}
