#pragma once
#include "../../test-results/premiere/student.h"
#include "punches.h"

// Student trailer. Coordinates use a 1920 × 1080 artboard for both masters.
static const char *boldText="AvenirNext-Bold";
static const char *blackFace="AvenirNext-Heavy";
static void pill(double x,double y,double w,double h,double r,Color c){
 auto p=CGPathCreateWithRoundedRect(CGRectMake(x,y,w,h),r,r,nullptr);
 CGContextAddPath(ctx,p); fill(c); CGContextFillPath(ctx); CGPathRelease(p);
}
static void drop(double y,double blur,double opacity){
 auto tint=CGColorCreateGenericRGB(.055,.022,.08,opacity);
 CGContextSetShadowWithColor(ctx,CGSizeMake(0,-y),blur,tint); CGColorRelease(tint);
}
static double pop(int n){
 double q=clamp(n/5.,0.,1.)-1;
 return 1.+2.45*q*q*q+1.45*q*q;
}
static void balloon(double w, bool me,Color c){
 // Rounded bubble with a single curled tail.
 CGContextSaveGState(ctx);
 if(me){CGContextTranslateCTM(ctx,w,0);CGContextScaleCTM(ctx,-1,1);}
 const double h=100,r=47;
 fill(c); CGContextBeginPath(ctx);
 CGContextMoveToPoint(ctx,r,0);CGContextAddLineToPoint(ctx,w-r,0);
 CGContextAddCurveToPoint(ctx,w-16,0,w,21,w,50);
 CGContextAddCurveToPoint(ctx,w,80,w-20,h,w-r,h);
 CGContextAddLineToPoint(ctx,49,h);
 CGContextAddCurveToPoint(ctx,35,h,26,96,21,93);
 CGContextAddCurveToPoint(ctx,11,100,-3,103,-17,101);
 CGContextAddCurveToPoint(ctx,0,90,3,83,2,68);
 CGContextAddCurveToPoint(ctx,0,57,0,54,0,50);
 CGContextAddCurveToPoint(ctx,0,20,20,0,r,0);
 CGContextFillPath(ctx);CGContextRestoreGState(ctx);
}
static void txtPop(const Copy& p,int frame){
 int age=frame-p.from;
 if(age<0||frame>=p.to)return;
 bool me=!strcmp(p.who,"me");
 bool pay=!strcmp(p.who,"payment");
 int i=&p-::messages;
 bool top=(i==0||i==2||i==7||i==9||i==11||i==13||i==15);
 double y=top?695:822;
 if(i==4)y=145;
 if(i==5)y=785;
 if(i==13||i==14)y=i==13?700:816;
 if(i==15||i==16)y= i==15?687:815;
 double sz=53,ww=measure(p.line,demi,sz,-1.15)+88;
 double x=me?W-ww-153:153;
 if(pay){x=104;y=152;ww=632;}
 double sm=.81+.19*pop(age);
 double ox=me?x+ww:x, oy=y+98;
 CGContextSaveGState(ctx);
 CGContextTranslateCTM(ctx,ox,oy);CGContextScaleCTM(ctx,sm,sm);CGContextTranslateCTM(ctx,x-ox,y-oy);
 CGContextSetAlpha(ctx,age==0?.86:1);
 CGContextSaveGState(ctx);drop(7,22,.47);
 if(pay)pill(0,0,ww,150,39,color(0xfff9ef,.98));
 else balloon(ww,me,color(me?0xad1744:0xfffbf4));
 CGContextRestoreGState(ctx);
 if(pay){
   pill(25,25,100,100,50,color(0xffc344));
   label("$",75,96,blackFace,62,0,color(0x3b1427),true);
   label(p.line,146,66,boldText,43,-1.1,color(0x29182b));
   label(p.tail,147,111,demi,33,-.55,color(0x72535a));
 }else{
   label(p.line,ww*.5,67,demi,sz,-1.15,color(me?0xfffaf3:0x25192c),true);
 }
 CGContextRestoreGState(ctx);
}
static void typing(int frame){
 if(frame<195||frame>=236)return;
 CGContextSaveGState(ctx);CGContextTranslateCTM(ctx,153,822);
 double sc=.78+.22*pop(frame-195);
 CGContextScaleCTM(ctx,sc,sc);
 CGContextSaveGState(ctx);drop(7,20,.4);balloon(159,false,color(0xfffbf4));CGContextRestoreGState(ctx);
 for(int i=0;i<3;i++){
  double z=max(0.,sin((frame-195)*.39-1.05*i));
  CGContextSetAlpha(ctx,.47+.52*z);
  pill(35+i*34,40-7*z,21,21,10.5,color(0x744853));
 }
 CGContextRestoreGState(ctx);
}
static void address(int f){
 if(f<13||f>=110)return;
 double a=windowAt(f,13,110,9,7);
 CGContextSaveGState(ctx);CGContextSetAlpha(ctx,a);
 softShade(222,164,475,148,color(0x30112e,.38));
 label("TEMPE, AZ",119,173,blackFace,49,.6,color(0xfff6e0),false,true);
 label("7:58 AM",121,214,boldText,31,1,color(0xffde8e),false,true);
 CGContextRestoreGState(ctx);
}
static void tape(double x,double y,double w,double h,Color c){
 fill(c);CGContextBeginPath(ctx);
 CGContextMoveToPoint(ctx,x+4,y+4);CGContextAddLineToPoint(ctx,x+w,y);
 CGContextAddLineToPoint(ctx,x+w-5,y+h*.49);CGContextAddLineToPoint(ctx,x+w+3,y+h-5);
 CGContextAddLineToPoint(ctx,x-4,y+h);CGContextAddLineToPoint(ctx,x+3,y+.68*h);
 CGContextClosePath(ctx);CGContextFillPath(ctx);
}
static void biography(const Copy& p,int f){
 if(f<p.from||f>=p.to)return;
 int j=&p-roster,age=f-p.from;
 double a=pop(age);
 CGContextSaveGState(ctx);
 softShade(208,465,770,409,color(0x1a0b1a,.77));
 CGContextTranslateCTM(ctx,116-76*(1-a),396);
 CGContextRotateCTM(ctx,((j%2)==0?-1.7:-2.8)*M_PI/180.);
 double size=71;
 if(measure(p.who,heavy,size,0)>704)size*=704./measure(p.who,heavy,size,0);
 double w=measure(p.who,heavy,size,0)+60;
 CGContextSaveGState(ctx);drop(6,10,.28);
 tape(0,0,w,103,color(0xffce55));CGContextRestoreGState(ctx);
 label(p.who,28,76,heavy,size,0,color(0x301329));
 label(p.line,12,174,boldText,53,-1.4,color(0xfffcf3),false,true);
 if(p.tail[0]&&age>=10){
   double r=pop(age-10);
   // The second half of each joke comes in one beat later.
   CGContextTranslateCTM(ctx,12,238+14*(1-r));CGContextScaleCTM(ctx,.91+.09*r,.91+.09*r);
   label(p.tail,0,0,boldText,53,-1.4,color(0xffe395),false,true);
 }
 CGContextRestoreGState(ctx);
}
static void memeText(const char* s,double x,double y,double size,Color c){
 CGContextSaveGState(ctx);
 // A small dark keyline keeps the text readable against the lawn and the sky.
 for(int n=0;n<12;n++)label(s,x+cos(n*M_PI/6)*3.8,y+sin(n*M_PI/6)*3.8,blackFace,size,-1.1,color(0x170e1d),true);
 label(s,x,y,blackFace,size,-1.1,c,true);CGContextRestoreGState(ctx);
}
static void gag(const Copy &q,int f){
 if(f<q.from||f>=q.to)return;
 int a=f-q.from;
 const string k=q.who;
 if(k=="sign"){
   CGContextSaveGState(ctx);CGContextTranslateCTM(ctx,960,524);
   CGContextRotateCTM(ctx,-.055);
   double s=.93+.07*pop(a);
   CGContextScaleCTM(ctx,s,s);
   double width=measure(q.line,heavy,117,1)+88;
   CGContextSaveGState(ctx);drop(12,24,.5);
   pill(-width/2,-94,width,171,18,color(0xfff4d7));CGContextRestoreGState(ctx);
   pill(11-width/2,-83,width-22,149,11,color(0x351727));
   pill(17-width/2,-77,width-34,137,5,color(0xfff4d7));
   label(q.line,0,31,heavy,117,1,color(0x351727),true);
   if(a>=12){
     double x=-width/2+36,end=min(1.,(a-11)/5.);
     line(x,32,x+(width-72)*end,32-80*end,15,color(0xca2142,.96));
     if(a>=17)line(-x+8,-35,x+14,44,6,color(0xad1744,.94));
   }
   CGContextRestoreGState(ctx);
 }else if(k=="aside"){
   memeText(q.line,960,929,64,color(0xfff5de));
 }else if(k=="gain"||k=="loss"){
   bool win=k=="gain";
   double y=win?804:196;
   memeText(q.line,960,y,62,color(0xfffbef));
   if(a>=10)memeText(q.tail,960,y+71+11*(1-pop(a-10)),55,color(win?0xffdb61:0xff767c));
 }else{
   double x=960;
   if(k=="student"&&f>=2052)x=1285;
   if(k=="friend")x=656;
   memeText(q.line,x,941,k=="president"?61:66,color(k=="friend"?0xffdd76:0xfffcf4));
 }
}
static void studentText(int frame){
 address(frame);
 for(const auto& p : ::messages)txtPop(p,frame);
 typing(frame);
 for(const auto& p:roster)biography(p,frame);
 for(const auto& p:jokes)gag(p,frame);
}
