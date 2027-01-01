#import <Foundation/Foundation.h>
#import <CoreGraphics/CoreGraphics.h>
#import <CoreText/CoreText.h>
#import <ImageIO/ImageIO.h>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>
#include <algorithm>
#include <string>
using namespace std;
static bool studentCut=false;
static const double PI=3.141592653589793;
static CGContextRef c;
struct Col {double r,g,b,a;};
static Col col(unsigned h,double a=1){return {((h>>16)&255)/255.,((h>>8)&255)/255.,(h&255)/255.,a};}
static void fill(Col v){CGContextSetRGBFillColor(c,v.r,v.g,v.b,v.a);}
static void stroke(Col v){CGContextSetRGBStrokeColor(c,v.r,v.g,v.b,v.a);}
static void rect(double x,double y,double w,double h,Col v){fill(v);CGContextFillRect(c,CGRectMake(x,y,w,h));}
static void line(double x,double y,double X,double Y,double w,Col v){stroke(v);CGContextSetLineWidth(c,w);CGContextBeginPath(c);CGContextMoveToPoint(c,x,y);CGContextAddLineToPoint(c,X,Y);CGContextStrokePath(c);}
static void circle(double x,double y,double r,Col v){fill(v);CGContextFillEllipseInRect(c,CGRectMake(x-r,y-r,r*2,r*2));}
static void ring(double x,double y,double r,double w,Col v){stroke(v);CGContextSetLineWidth(c,w);CGContextStrokeEllipseInRect(c,CGRectMake(x-r,y-r,2*r,2*r));}
static double smooth(double a,double b,double x){x=max(0.,min(1.,(x-a)/(b-a)));return x*x*(3-2*x);}
static double out(double a,double b,double x){x=max(0.,min(1.,(x-a)/(b-a)));return 1-pow(1-x,3);}
static double rnd(int i){unsigned n=(unsigned)i*747796405u+2891336453u;n=((n>>((n>>28)+4))^n)*277803737u;n=(n>>22)^n;return n/4294967295.;}
static void gradient(CGPoint a,CGPoint b,vector<Col> colors,vector<CGFloat> loc){
 vector<CGFloat> rgba;for(auto v:colors){rgba.push_back(v.r);rgba.push_back(v.g);rgba.push_back(v.b);rgba.push_back(v.a);}
 CGColorSpaceRef s=CGColorSpaceCreateDeviceRGB();CGGradientRef g=CGGradientCreateWithColorComponents(s,rgba.data(),loc.data(),colors.size());
 CGContextDrawLinearGradient(c,g,a,b,kCGGradientDrawsBeforeStartLocation|kCGGradientDrawsAfterEndLocation);CGGradientRelease(g);CGColorSpaceRelease(s);
}
static void radial(double x,double y,double r,Col a,Col b){
 CGColorSpaceRef s=CGColorSpaceCreateDeviceRGB();CGFloat v[]={a.r,a.g,a.b,a.a,b.r,b.g,b.b,b.a},l[]={0,1};CGGradientRef g=CGGradientCreateWithColorComponents(s,v,l,2);
 CGContextDrawRadialGradient(c,g,CGPointMake(x,y),0,CGPointMake(x,y),r,kCGGradientDrawsAfterEndLocation);CGGradientRelease(g);CGColorSpaceRelease(s);
}
static void diamond(double x,double y,double r,Col v){fill(v);CGContextBeginPath(c);CGContextMoveToPoint(c,x,y-r);CGContextAddLineToPoint(c,x+r*.68,y);CGContextAddLineToPoint(c,x,y+r);CGContextAddLineToPoint(c,x-r*.68,y);CGContextClosePath(c);CGContextFillPath(c);}
static void star(double x,double y,double r,Col v){
 fill(v);CGContextBeginPath(c);for(int k=0;k<8;k++){double a=-PI/2+k*PI/4, d=k%2?r*.19:r;double X=x+cos(a)*d,Y=y+sin(a)*d;if(!k)CGContextMoveToPoint(c,X,Y);else CGContextAddLineToPoint(c,X,Y);}CGContextClosePath(c);CGContextFillPath(c);
}
// Paths and proportions are the original lettering from client/start.js.
static const char* letters="CAMPUSHO";
static const int widths[]={72,80,90,72,74,68,76,84};
static int idx(char ch){return (int)(strchr(letters,ch)-letters);}
// SVG endpoint elliptical arcs, converted to cubic curves.
static void arc(CGMutablePathRef p,double x1,double y1,double rx,double ry,int large,int sweep,double x2,double y2){
 rx=fabs(rx);ry=fabs(ry);if(!rx||!ry){CGPathAddLineToPoint(p,nullptr,x2,y2);return;}
 double xp=(x1-x2)/2,yp=(y1-y2)/2;
 double lam=xp*xp/(rx*rx)+yp*yp/(ry*ry);if(lam>1){rx*=sqrt(lam);ry*=sqrt(lam);}
 double num=max(0.,rx*rx*ry*ry-rx*rx*yp*yp-ry*ry*xp*xp),den=rx*rx*yp*yp+ry*ry*xp*xp;
 double k=(large==sweep?-1:1)*sqrt(num/den),cxp=k*rx*yp/ry,cyp=-k*ry*xp/rx;
 double cx=cxp+(x1+x2)/2,cy=cyp+(y1+y2)/2;
 double a=atan2((yp-cyp)/ry,(xp-cxp)/rx),b=atan2((-yp-cyp)/ry,(-xp-cxp)/rx),d=b-a;
 if(sweep&&d<0)d+=2*PI;if(!sweep&&d>0)d-=2*PI;
 int n=(int)ceil(fabs(d)/(PI/2));double dt=d/n;
 for(int j=0;j<n;j++){double t=a+j*dt,u=t+dt,h=4./3*tan(dt/4);
 CGPathAddCurveToPoint(p,nullptr,cx+rx*(cos(t)-h*sin(t)),cy+ry*(sin(t)+h*cos(t)),cx+rx*(cos(u)+h*sin(u)),cy+ry*(sin(u)-h*cos(u)),cx+rx*cos(u),cy+ry*sin(u));}
}
static CGPathRef glyph(char ch){
 CGMutablePathRef p=CGPathCreateMutable();
 #define M(x,y) CGPathMoveToPoint(p,nullptr,x,y)
 #define L(x,y) CGPathAddLineToPoint(p,nullptr,x,y)
 #define B(a,b,d,e,f,g) CGPathAddCurveToPoint(p,nullptr,a,b,d,e,f,g)
 switch(ch){
 case 'C':M(64,27);arc(p,64,27,34,38,1,0,64,73);break;
 case 'A':M(9,88);L(40,12);L(71,88);M(23,62);L(57,62);break;
 case 'M':M(9,88);L(9,12);L(45,58);L(81,12);L(81,88);break;
 case 'P':M(10,88);L(10,12);L(38,12);arc(p,38,12,24,22,0,1,38,57);L(10,57);break;
 case 'U':M(9,12);L(9,54);arc(p,9,54,28,34,0,0,65,54);L(65,12);break;
 case 'S':M(57,23);B(44,5,11,9,12,31);B(13,53,58,45,58,69);B(58,92,20,95,9,75);break;
 case 'H':M(10,12);L(10,88);M(66,12);L(66,88);M(10,50);L(66,50);break;
 case 'O':M(42,12);arc(p,42,12,33,38,1,0,42,88);arc(p,42,88,33,38,1,0,42,12);CGPathCloseSubpath(p);break;
 }
 #undef M
 #undef L
 #undef B
 return p;
}
static CGPathRef glyphs[8];
static void letterPath(char ch){CGContextBeginPath(c);CGContextAddPath(c,glyphs[idx(ch)]);}
static void drawWord(const char* word,double cx,double cy,double scale,double angle,bool gold,double alpha){
 const int t1[]={-4,2,-2,3,-2,4},t2[]={-6,5,-3,6,-8};const int* tilt=gold?t2:t1;
 int n=(int)strlen(word);double width=0;for(int i=0;i<n;i++)width+=widths[idx(word[i])]+(i<n-1?25:0);
 CGContextSaveGState(c);CGContextSetAlpha(c,alpha);CGContextTranslateCTM(c,cx,cy);CGContextRotateCTM(c,angle*PI/180);CGContextScaleCTM(c,scale,scale);CGContextTranslateCTM(c,-width/2,-50);
 CGContextSetLineCap(c,kCGLineCapRound);CGContextSetLineJoin(c,kCGLineJoinRound);
 // Every layer uses the same original glyph paths and individual tilts.
 for(int pass=0;pass<5;pass++){
 double x=0;
 for(int i=0;i<n;i++){char ch=word[i];int w=widths[idx(ch)];
 CGContextSaveGState(c);CGContextTranslateCTM(c,x+w/2.,i%2?5:-4);CGContextRotateCTM(c,tilt[i]*PI/180);CGContextTranslateCTM(c,-w/2.,-50);
 if(pass<3){
 double dy=pass==0?14:pass==1?8:3;double sw=pass==0?44:pass==1?38:37;
 CGContextTranslateCTM(c,0,dy);letterPath(ch);CGContextSetLineWidth(c,sw);stroke(pass==0?col(0x200b19,.88):pass==1?col(0x51122a):col(0x8c2c39));CGContextStrokePath(c);
 }else if(pass==3){
 letterPath(ch);CGContextSetLineWidth(c,21);CGContextReplacePathWithStrokedPath(c);CGContextClip(c);
 gradient(CGPointMake(0,4),CGPointMake(0,100),gold?vector<Col>{col(0xffefad),col(0xffcf47),col(0xf7a51a)}:vector<Col>{col(0xfff9e8),col(0xffedcf),col(0xe8c69c)},{0,.47,1});
 }else{
 CGContextTranslateCTM(c,0,-3);letterPath(ch);CGContextSetLineWidth(c,4);stroke(col(0xffffff,.33));CGContextStrokePath(c);
 }
 CGContextRestoreGState(c);x+=w+25;
 }}
 CGContextRestoreGState(c);
}
static void textAt(const char* str,double x,double y,double size,double tracking,Col v,const char* fontName="AvenirNext-DemiBold"){
 CFStringRef s=CFStringCreateWithCString(nullptr,str,kCFStringEncodingUTF8);
 CFStringRef fn=CFStringCreateWithCString(nullptr,fontName,kCFStringEncodingUTF8);
 CTFontRef font=CTFontCreateWithName(fn,size,nullptr);
 CGColorSpaceRef sp=CGColorSpaceCreateDeviceRGB();CGFloat comps[]={v.r,v.g,v.b,v.a};CGColorRef color=CGColorCreate(sp,comps);
 CFNumberRef kern=CFNumberCreate(nullptr,kCFNumberCGFloatType,&tracking);
 const void* keys[]={kCTFontAttributeName,kCTForegroundColorAttributeName,kCTKernAttributeName};const void* vals[]={font,color,kern};
 CFDictionaryRef attrs=CFDictionaryCreate(nullptr,keys,vals,3,&kCFTypeDictionaryKeyCallBacks,&kCFTypeDictionaryValueCallBacks);
 CFAttributedStringRef as=CFAttributedStringCreate(nullptr,s,attrs);CTLineRef l=CTLineCreateWithAttributedString(as);
 double w=CTLineGetTypographicBounds(l,nullptr,nullptr,nullptr);
 CGContextSaveGState(c);CGContextTranslateCTM(c,x-w/2,y);CGContextScaleCTM(c,1,-1);CGContextSetTextPosition(c,0,0);CTLineDraw(l,c);CGContextRestoreGState(c);
 CFRelease(l);CFRelease(as);CFRelease(attrs);CFRelease(kern);CGColorRelease(color);CGColorSpaceRelease(sp);CFRelease(font);CFRelease(fn);CFRelease(s);
}
struct Layout {double w,h,cx,rad,sy,wordScale;bool vertical;};
static CGColorSpaceRef rgb;
static CGContextRef bitmap(int w,int h,void* ptr=nullptr){return CGBitmapContextCreate(ptr,w,h,8,w*4,rgb,kCGImageAlphaPremultipliedFirst|kCGBitmapByteOrder32Little);}
static void setup(CGContextRef ctx,int w,int h,Layout l){c=ctx;CGContextTranslateCTM(c,0,h);CGContextScaleCTM(c,w/l.w,-h/l.h);}
static void mountain(Layout l,int layer,double shift){
 const double base[]={657,718,786,890};const double amp[]={55,53,47,38};
 const unsigned colors[]={0x87363c,0x5b2033,0x321426,0x190e1c};
 double b=base[layer],a=amp[layer];CGMutablePathRef p=CGPathCreateMutable();
 auto elev=[&](double x){
  double ridge=.40*sin(x*.008+layer*2.5)+.22*sin(x*.018+layer*1.6)+.11*sin(x*.037+layer*.7)+.045*sin(x*.082+layer)+.025*sin(x*.19+layer*4);
  // Flat-topped sandstone buttes punctuate the distant mountain ranges.
  double mesa=0;
  for(int k=0;k<5;k++){
   double center=(k+.32+.36*rnd(k+layer*11+42))*l.w/5;
   double span=(.055+.045*rnd(k+layer*11+73))*l.w;
   double u=fabs(x-center)/span;
   double shelf=1-smooth(.30,.78,u);
   mesa=max(mesa,shelf*(.28+.38*rnd(k+layer*11+92)));
  }
  return b+a*(ridge-mesa);
 };
 CGPathMoveToPoint(p,nullptr,-100,elev(-100)+shift);
 for(double x=-96;x<=l.w+100;x+=4)CGPathAddLineToPoint(p,nullptr,x,elev(x)+shift);
 CGPathAddLineToPoint(p,nullptr,l.w+100,1100);CGPathAddLineToPoint(p,nullptr,-100,1100);CGPathCloseSubpath(p);
 CGContextSaveGState(c);CGContextAddPath(c,p);CGContextClip(c);
 gradient(CGPointMake(0,b-50),CGPointMake(0,1080),{col(colors[layer]),col(layer==0?0x572237:layer==1?0x3c182d:layer==2?0x211222:0x130d19)},{0,1});
 // Contour lines follow each ridge and disappear into the valley.
 for(int k=1;k<13;k++){
  CGContextBeginPath(c);
  for(double x=-100;x<=l.w+100;x+=7){
   double y=elev(x)+shift+k*5.2+sin(x*.022+k*.35)*k*.48;
   if(x==-100)CGContextMoveToPoint(c,x,y);else CGContextAddLineToPoint(c,x,y);
  }
  stroke(col(0xffa361,(13-k)*.006));CGContextSetLineWidth(c,k%4==0?1.1:.6);CGContextStrokePath(c);
 }
 // Fine diagonal erosion marks on the nearer faces of the sandstone.
 for(int j=0;j<(l.vertical?100:260);j++){
  double x=rnd(j*5+layer*501+21)*l.w;
  double y=elev(x)+shift+3+rnd(j*5+layer*501+22)*65;
  double len=3+rnd(j*5+layer*501+23)*15;
  line(x,y,x-len*.43,y+len,.65,col(0xffa46a,.045+.055*rnd(j*5+layer*501+24)));
 }
 CGContextRestoreGState(c);CGContextAddPath(c,p);stroke(col(0xffaa70,layer==0?.37:layer==1?.23:.12));CGContextSetLineWidth(c,1.4);CGContextStrokePath(c);CGPathRelease(p);
}
// Palm fronds are tapered silhouettes built around a bending cubic spine.
static CGPoint bez(CGPoint a,CGPoint b,CGPoint d,CGPoint e,double t){
 double u=1-t;return CGPointMake(u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*d.x+t*t*t*e.x,u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*d.y+t*t*t*e.y);
}
static void frond(CGPoint o,double dx,double dy,double bend,Col color){
 CGPoint b=CGPointMake(o.x+dx*.28,o.y+dy*.7-bend),d=CGPointMake(o.x+dx*.72,o.y+dy-bend*.7),e=CGPointMake(o.x+dx,o.y+dy);
 CGContextBeginPath(c);CGContextMoveToPoint(c,o.x,o.y);CGContextAddCurveToPoint(c,b.x,b.y,d.x,d.y,e.x,e.y);
 stroke(color);CGContextSetLineWidth(c,2.5);CGContextStrokePath(c);
 for(int j=2;j<=15;j++){
  double t=j/17.;CGPoint p=bez(o,b,d,e,t),q=bez(o,b,d,e,min(1.,t+.025));
  double vx=q.x-p.x,vy=q.y-p.y,n=hypot(vx,vy);vx/=n;vy/=n;
  double len=(10+17*sin(PI*t))*(1-.48*t)*hypot(dx,dy)/100;
  for(int side=-1;side<=1;side+=2){
   double nx=-vy*side,ny=vx*side;
   CGPoint tip=CGPointMake(p.x+nx*len+vx*len*.78,p.y+ny*len+vy*len*.78+len*.25);
   fill(color);CGContextBeginPath(c);CGContextMoveToPoint(c,p.x-vx*2.4,p.y-vy*2.4);
   CGContextAddQuadCurveToPoint(c,p.x+nx*len*.6+vx*3,p.y+ny*len*.6,tip.x,tip.y);
   CGContextAddQuadCurveToPoint(c,p.x+nx*len*.22+vx*3,p.y+ny*len*.22,p.x+vx*4,p.y+vy*4);
   CGContextClosePath(c);CGContextFillPath(c);
  }
 }
}
static void palm(double x,double base,double height,double lean,double scale,double phase,Col color){
 double topX=x+lean,topY=base-height;
 fill(color);CGContextBeginPath(c);CGContextMoveToPoint(c,x-10*scale,base);
 CGContextAddCurveToPoint(c,x-3*scale,base-height*.38,topX+10*scale,topY+height*.28,topX,topY);
 CGContextAddLineToPoint(c,topX+5*scale,topY);
 CGContextAddCurveToPoint(c,topX+22*scale,topY+height*.31,x+15*scale,base-height*.28,x+12*scale,base);
 CGContextClosePath(c);CGContextFillPath(c);
 for(int j=1;j<22;j++){
  double t=j/23.,xx=x+lean*(1-pow(1-t,1.6)),yy=base-height*t;
  line(xx-6*scale,yy,xx+8*scale,yy-3*scale,1.2*scale,col(0xc9704a,.19));
 }
 CGPoint o=CGPointMake(topX,topY);
 const double dx[]={-87,-75,-48,-19,15,43,73,93,62,-55};
 const double dy[]={21,-17,-37,-42,-40,-34,-17,22,43,43};
 for(int j=0;j<10;j++){
  double sway=sin(phase*1.2+j*.61)*3*scale;
  frond(o,dx[j]*scale+sway,dy[j]*scale+cos(phase+j)*2*scale,(j<8?18:0)*scale,color);
 }
 circle(topX,topY,7*scale,color);
}
static void backdrop(Layout l,double time){
 rect(0,0,l.w,l.h,col(0x180d20));
 gradient(CGPointMake(0,0),CGPointMake(0,1080),{col(0x190e29),col(0x4f1734),col(0x9f3949),col(0xef8050),col(0x54243b),col(0x1b1022)},{0,.26,.49,.63,.83,1});
 radial(l.cx,420,l.vertical?440:680,col(0xffa950,.45),col(0xff7546,0));
 // The quiet stars sit above the desert haze.
 for(int i=0;i<(l.vertical?145:390);i++){
  double x=rnd(i*7+13)*l.w,y=rnd(i*7+14)*580;
  double a=(.10+.38*rnd(i*7+15))*(1-smooth(290,590,y));
  if(i%23==0)star(x,y,2.8,col(0xffe7ad,a));else circle(x,y,.45+1.1*rnd(i*7+16),col(0xffdfad,a));
 }
 // Broad, thin rays radiate from the sunset.
 for(int i=0;i<48;i++){
  double a=(i/48.)*2*PI, r=l.rad+18, R=l.rad+140+150*rnd(i+889);
  if(sin(a)>.75)continue;
  line(l.cx+cos(a)*r,l.sy+sin(a)*r,l.cx+cos(a)*R,l.sy+sin(a)*R,i%4==0?1.3:.7,col(0xffbc70,i%4==0?.23:.11));
 }
 ring(l.cx,l.sy,l.rad+14,1.2,col(0xffbd72,.48));
 ring(l.cx,l.sy,l.rad+21,.65,col(0xffbd72,.24));
 CGContextSaveGState(c);CGContextAddEllipseInRect(c,CGRectMake(l.cx-l.rad,l.sy-l.rad,l.rad*2,l.rad*2));CGContextClip(c);
 gradient(CGPointMake(l.cx,l.sy-l.rad),CGPointMake(l.cx,l.sy+l.rad),{col(0xffe7a0),col(0xfbb44e),col(0xe9783c),col(0xb84b46),col(0x67223e)},{0,.28,.52,.75,1});
 radial(l.cx-l.rad*.31,l.sy-l.rad*.43,l.rad*1.1,col(0xfff2bf,.52),col(0xffbd5b,0));
 // Engraved horizontal lines, increasingly prominent toward the bottom.
 for(double y=l.sy-l.rad+3;y<l.sy+l.rad;y+=5.6){
  double f=(y-(l.sy-l.rad))/(2*l.rad);
  line(l.cx-l.rad,y,l.cx+l.rad,y,.7,col(0x6d2640,.035+.19*f*f));
 }
 CGContextRestoreGState(c);
 ring(l.cx,l.sy,l.rad,1.6,col(0xffe2a0,.88));
 // A luminous glancing edge, tucked into the rim.
 CGContextSaveGState(c);CGContextTranslateCTM(c,l.cx-l.rad*.70,l.sy-l.rad*.70);
 CGContextScaleCTM(c,2.6,.42);radial(0,0,48,col(0xffe9ac,.53),col(0xffac60,0));CGContextRestoreGState(c);
}
static void vignette(Layout l){
 CGContextSaveGState(c);CGContextTranslateCTM(c,l.cx,510);CGContextScaleCTM(c,l.w/2,650);
 radial(0,0,1.48,col(0x130b1a,0),col(0x100a18,.67));CGContextRestoreGState(c);
}
static void ornaments(Layout l,double time){
 double a=smooth(.75,1.5,time);
 if(a<=0)return;
 CGContextSaveGState(c);CGContextSetAlpha(c,a);
 // Small rule-and-diamond separators preserve space around the copy.
 double y=656,span=l.vertical?112:162;
 line(l.cx-span,y,l.cx-12,y,1,col(0xffd693,.65));line(l.cx+12,y,l.cx+span,y,1,col(0xffd693,.65));
 diamond(l.cx,y,6,col(0xffda9a));
 CGContextRestoreGState(c);
}
static void render(Layout l,double time,CGImageRef bg,CGImageRef grain,int frame){
 double reveal=out(0,.85,time),move=1.0-smooth(0,5.7,time);
 // Image coordinates are flipped once to preserve Quartz's top-down layout.
 CGContextSaveGState(c);CGContextTranslateCTM(c,0,l.h);CGContextScaleCTM(c,1,-1);
 CGContextDrawImage(c,CGRectMake(0,0,l.w,l.h),bg);CGContextRestoreGState(c);
 for(int k=0;k<4;k++)mountain(l,k,(k+1)*move*3.0);
 if(l.vertical){
  palm(-15,890,410,37,1.05,time,col(0x2c1424));palm(l.w+22,901,360,-39,.9,time+.7,col(0x271222));
  palm(5,995,260,24,.72,time+2,col(0x1a101e));palm(l.w+2,1000,232,-22,.68,time+1,col(0x1a101e));
 }else{
  palm(95,875,410,43,1.18,time,col(0x321728));palm(206,838,282,-13,.78,time+.6,col(0x421b2d));
  palm(l.w-83,890,445,-38,1.23,time+1,col(0x301527));palm(l.w-224,848,285,27,.82,time+2,col(0x411a2c));
  palm(10,1000,300,55,.93,time+1,col(0x1c1120));palm(l.w-9,1010,318,-46,.96,time+2,col(0x1a1020));
 }
 // Darkened foreground creates a calm field for the typography.
 gradient(CGPointMake(0,606),CGPointMake(0,1080),{col(0x241326,0),col(0x221325,.30),col(0x160e1c,.60)},{0,.48,1});
 vignette(l);
 // Faint drifting dust. Each particle has an independent phase.
 for(int i=0;i<(l.vertical?34:85);i++){
  double x=rnd(i*5+2101)*l.w+sin(time*.7+i)*7,y=180+rnd(i*5+2102)*705-time*(1+rnd(i*5+2103)*3);
  double a=(.10+.22*rnd(i*5+2104))*(.72+.28*sin(time*1.8+i));
  circle(x,y,.6+1.1*rnd(i*5+2105),col(0xffd18a,a));
 }
 // Original game lettering arrives in two staggered beats.
 double s1=out(0,.58,time),s2=out(.18,.83,time);
 if(s1>0)drawWord("CAMPUS",l.cx, (l.vertical?332:303)+(1-s1)*106,l.wordScale*(1+.08*(1-s1)),-3,false,s1);
 if(s2>0)drawWord("CHAOS",l.cx,(l.vertical?462:525)+(1-s2)*139,l.wordScale*1.26*(1+.19*(1-s2)),-3,true,s2);
 // A fleeting horizontal glint underscores the impact.
 double gl=smooth(.12,.38,time)*(1-smooth(.55,1.1,time));
 if(gl>0){CGContextSaveGState(c);CGContextTranslateCTM(c,l.cx-l.rad*.7+time*l.rad*1.4,l.vertical?393:400);CGContextScaleCTM(c,5,.18);radial(0,0,27,col(0xffe4ac,.55*gl),col(0xffa75c,0));CGContextRestoreGState(c);}
 ornaments(l,time);
 double a=smooth(.90,1.55,time),b=smooth(1.40,2.05,time);
 double ty=l.vertical?731:724;
 if(a>0)textAt(studentCut?"WE MADE THIS":"FROM LOST FRESHMAN",l.cx,ty+(1-a)*10,l.vertical?25:32,l.vertical?2.5:4,col(0xffedcf,a));
 if(b>0)textAt(studentCut?"INSTEAD OF GOING TO CLASS.":"TO CAMPUS LEGEND.",l.cx,ty+42+(1-b)*10,l.vertical?25:32,l.vertical?2.5:4,col(0xffedcf,b));
 double cs=smooth(2.35,2.95,time);
 if(cs>0){
  double y=l.vertical?864:857,hw=l.vertical?116:133;
  CGContextSaveGState(c);CGContextSetAlpha(c,cs);
  CGPathRef box=CGPathCreateWithRoundedRect(CGRectMake(l.cx-hw,y-30,2*hw,52),26,26,nullptr);
  CGContextAddPath(c,box);fill(col(0x301627,.72));CGContextFillPath(c);
  CGContextAddPath(c,box);stroke(col(0xf3b965,.77));CGContextSetLineWidth(c,1.15);CGContextStrokePath(c);CGPathRelease(box);
  textAt("COMING SOON",l.cx,y+6,21,3.2,col(0xffdc94));
  diamond(l.cx-hw+13,y-4,3,col(0xffce7c));diamond(l.cx+hw-13,y-4,3,col(0xffce7c));
  CGContextRestoreGState(c);
 }
 // Frame-varying fine grain is drawn with a small offset.
 CGContextSaveGState(c);CGContextSetAlpha(c,.032);CGContextSetInterpolationQuality(c,kCGInterpolationNone);
 double ox=floor(rnd(frame*13+9)*32),oy=floor(rnd(frame*13+10)*32);
 CGContextTranslateCTM(c,-ox,l.h-oy);CGContextScaleCTM(c,1,-1);
 CGContextDrawImage(c,CGRectMake(0,0,l.w+32,l.h+32),grain);CGContextRestoreGState(c);
 double opacity=1-smooth(0,.13,time);if(frame>=138)opacity=max(opacity,smooth(137,143,frame));
 if(opacity>0)rect(0,0,l.w,l.h,col(0x000000,opacity));
}
static CGImageRef makeGrain(Layout l){
 int w=(int)ceil(l.w+32),h=(int)ceil(l.h+32);
 CGContextRef g=bitmap(w,h);unsigned char* p=(unsigned char*)CGBitmapContextGetData(g);
 unsigned int seed=184721;
 for(int i=0;i<w*h;i++){seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;unsigned char v=seed&255;p[i*4]=p[i*4+1]=p[i*4+2]=v;p[i*4+3]=255;}
 CGImageRef img=CGBitmapContextCreateImage(g);CGContextRelease(g);return img;
}
static void png(CGContextRef ctx,const char* path){
 CGImageRef im=CGBitmapContextCreateImage(ctx);
 CFURLRef url=CFURLCreateFromFileSystemRepresentation(nullptr,(const UInt8*)path,strlen(path),false);
 CGImageDestinationRef dst=CGImageDestinationCreateWithURL(url,CFSTR("public.png"),1,nullptr);
 CGImageDestinationAddImage(dst,im,nullptr);CGImageDestinationFinalize(dst);CFRelease(dst);CFRelease(url);CGImageRelease(im);
}
int main(int argc,char** argv){
 @autoreleasepool{
 if(argc<3){fprintf(stderr,"Usage: render landscape|vertical|student preview FRAME PATH | stream\n");return 1;}
 studentCut=strcmp(argv[1],"student")==0;
 bool v=strcmp(argv[1],"vertical")==0;int W=v?1080:3840,H=v?1920:2160;
 Layout l=v?Layout{607.5,1080,303.75,245,414,.81,true}:Layout{1920,1080,960,340,436,1.52,false};
 rgb=CGColorSpaceCreateDeviceRGB();for(int i=0;i<8;i++)glyphs[i]=glyph(letters[i]);
 CGContextRef ctx=bitmap(W,H),base=bitmap(W,H);if(!ctx||!base)return 2;
 setup(base,W,H,l);backdrop(l,0);CGImageRef bg=CGBitmapContextCreateImage(base);CGContextRelease(base);
 CGImageRef grain=makeGrain(l);bool preview=strcmp(argv[2],"preview")==0;
 int start=preview&&argc>=5?atoi(argv[3]):0,end=preview?start+1:144;
 for(int f=start;f<end;f++){
  @autoreleasepool{
  CGContextSaveGState(ctx);setup(ctx,W,H,l);render(l,f/24.,bg,grain,f);
  if(preview)png(ctx,argv[4]);else {void* p=CGBitmapContextGetData(ctx);size_t sz=(size_t)W*H*4;if(fwrite(p,1,sz,stdout)!=sz)return 3;}
  CGContextRestoreGState(ctx);
  if(f%24==0)fprintf(stderr,"%s frame %d/144\n",v?"vertical":"landscape",f);
  }
 }
 if(!preview)fflush(stdout);CGImageRelease(bg);CGImageRelease(grain);CGContextRelease(ctx);for(auto p:glyphs)CGPathRelease(p);CGColorSpaceRelease(rgb);
 }
}
