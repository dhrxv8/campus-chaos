#import <CoreGraphics/CoreGraphics.h>
#import <CoreText/CoreText.h>
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <map>
#include <string>
#include <vector>

using namespace std;
static const int FPS=24;
static int W=1920,H=1080;
static CGContextRef ctx;
struct Color { CGFloat r,g,b,a; };
static Color color(unsigned x,CGFloat a=1) {
  return {((x>>16)&255)/255.,((x>>8)&255)/255.,(x&255)/255.,a};
}
static void fill(Color c) { CGContextSetRGBFillColor(ctx,c.r,c.g,c.b,c.a); }
static void box(double x,double y,double w,double h,Color c) {
  fill(c); CGContextFillRect(ctx,CGRectMake(x,y,w,h));
}
static void line(double x,double y,double xx,double yy,double w,Color c) {
  CGContextSetRGBStrokeColor(ctx,c.r,c.g,c.b,c.a);
  CGContextSetLineWidth(ctx,w); CGContextBeginPath(ctx);
  CGContextMoveToPoint(ctx,x,y); CGContextAddLineToPoint(ctx,xx,yy); CGContextStrokePath(ctx);
}
static double ease(double a,double b,double t) {
  double v=clamp((t-a)/(b-a),0.,1.); return v*v*(3-2*v);
}
static double windowAt(double t,double a,double b,double enter=.18,double leave=.16) {
  return ease(a,a+enter,t)*(1-ease(b-leave,b,t));
}
static CGColorSpaceRef space;
static void grad(double x,double y,double xx,double yy,vector<Color> colors,vector<CGFloat> stops) {
  vector<CGFloat> v; for(auto c:colors){v.push_back(c.r);v.push_back(c.g);v.push_back(c.b);v.push_back(c.a);}
  CGGradientRef g=CGGradientCreateWithColorComponents(space,v.data(),stops.data(),colors.size());
  CGContextDrawLinearGradient(ctx,g,CGPointMake(x,y),CGPointMake(xx,yy),
      kCGGradientDrawsBeforeStartLocation|kCGGradientDrawsAfterEndLocation);
  CGGradientRelease(g);
}
static void clippedGrad(CGRect r,double x,double y,double xx,double yy,vector<Color> colors,vector<CGFloat> stops) {
  CGContextSaveGState(ctx); CGContextClipToRect(ctx,r); grad(x,y,xx,yy,colors,stops); CGContextRestoreGState(ctx);
}
static void softShade(double x,double y,double rx,double ry,Color ink) {
  CGContextSaveGState(ctx);CGContextTranslateCTM(ctx,x,y);CGContextScaleCTM(ctx,rx,ry);
  CGFloat v[]={ink.r,ink.g,ink.b,ink.a, ink.r,ink.g,ink.b,ink.a*.80, ink.r,ink.g,ink.b,0};
  CGFloat stops[]={0,.48,1};
  CGGradientRef g=CGGradientCreateWithColorComponents(space,v,stops,3);
  CGContextDrawRadialGradient(ctx,g,CGPointZero,0,CGPointZero,1,0);
  CGGradientRelease(g);CGContextRestoreGState(ctx);
}
static map<string,CTFontRef> fonts;
static CTFontRef getFont(const char* name,double size) {
  string k=string(name)+":"+to_string(size);
  if(!fonts.count(k)){
    CFStringRef s=CFStringCreateWithCString(nullptr,name,kCFStringEncodingUTF8);
    fonts[k]=CTFontCreateWithName(s,size,nullptr); CFRelease(s);
  }
  return fonts[k];
}
static CTLineRef makeLine(const char* s,const char* font,double size,double tracking,Color c) {
  CFStringRef str=CFStringCreateWithCString(nullptr,s,kCFStringEncodingUTF8);
  CGFloat rgba[]={c.r,c.g,c.b,c.a}; CGColorRef ink=CGColorCreate(space,rgba);
  CFNumberRef kern=CFNumberCreate(nullptr,kCFNumberCGFloatType,&tracking);
  const void* keys[]={kCTFontAttributeName,kCTForegroundColorAttributeName,kCTKernAttributeName};
  const void* vals[]={getFont(font,size),ink,kern};
  CFDictionaryRef attrs=CFDictionaryCreate(nullptr,keys,vals,3,&kCFTypeDictionaryKeyCallBacks,&kCFTypeDictionaryValueCallBacks);
  CFAttributedStringRef a=CFAttributedStringCreate(nullptr,str,attrs);
  CTLineRef l=CTLineCreateWithAttributedString(a);
  CFRelease(a);CFRelease(attrs);CFRelease(kern);CGColorRelease(ink);CFRelease(str);return l;
}
static const char* demi="AvenirNext-DemiBold";
static const char* heavy="AvenirNextCondensed-Heavy";
static double measure(const char* s,const char* font,double size,double tracking=0) {
  CTLineRef l=makeLine(s,font,size,tracking,color(0xffffff));
  double w=CTLineGetTypographicBounds(l,nullptr,nullptr,nullptr); CFRelease(l);return w;
}
// Position is a top-down baseline. Text is drawn in Quartz's native text coordinates.
static void label(const char* s,double x,double y,const char* font,double size,double tracking,
                  Color ink,bool centered=false,bool shadow=false) {
  CTLineRef l=makeLine(s,font,size,tracking,ink);
  double w=CTLineGetTypographicBounds(l,nullptr,nullptr,nullptr);
  if(centered)x-=w/2;
  CGContextSaveGState(ctx); CGContextTranslateCTM(ctx,x,y); CGContextScaleCTM(ctx,1,-1);
  if(shadow){
    CGColorRef dark=CGColorCreateGenericRGB(0.05,0.015,0.035,.9);
    CGContextSetShadowWithColor(ctx,CGSizeMake(0,-3),5,dark);CGColorRelease(dark);
  }
  CGContextSetTextPosition(ctx,0,0); CTLineDraw(l,ctx);
  CGContextRestoreGState(ctx); CFRelease(l);
}
static void fadeLayer(double a) {if(a>0)box(0,0,W,H,color(0x000000,a));}
static void subtitles(const char* text,double alpha) {
  if(alpha<=0)return;
  CGContextSaveGState(ctx);CGContextSetAlpha(ctx,alpha);
  // The shade is feathered over the lower fifth and remains inside the picture.
  clippedGrad(CGRectMake(0,805,W,231),0,805,0,1036,
      {color(0x160d1c,0),color(0x160d1c,.52),color(0x160d1c,.77)},{0,.48,1});
  double sz=47,track=.1;
  vector<string> words;string in=text,word;
  size_t pos=0;while(pos<in.size()){
    size_t end=in.find(' ',pos);if(end==string::npos)end=in.size();
    words.push_back(in.substr(pos,end-pos));pos=end+1;
  }
  vector<string> rows;string row;
  for(auto &w:words){
    string trial=row.empty()?w:row+" "+w;
    if(!row.empty() && measure(trial.c_str(),demi,sz,track)>1550){rows.push_back(row);row=w;}
    else row=trial;
  }
  if(!row.empty())rows.push_back(row);
  double y=991-(rows.size()-1)*57;
  for(auto &r:rows){label(r.c_str(),W/2.,y,demi,sz,track,color(0xfff2db),true,true);y+=57;}
  CGContextRestoreGState(ctx);
}
struct Cue {double a,b;const char* text;};
static const Cue dialogue[]={
 {1.2,5.3,"They told us college would be the best four years of our lives."},
 {5.8,8.35,"A place to discover who we are."},
 {8.7,11.2,"A place to build our future."},
 {11.6,14.48,"A place to make responsible decisions."},
 {17,18.45,"Well… that’s new."},
 {29,31.5,"Thousands of students."},
 {33,35.5,"One enormous campus."},
 {37,40,"Unlimited opportunities…"},
 {43,46,"…to make questionable decisions."},
 {74.2,75,"So…"},
 {75.3,77.9,"What kind of student are you going to be?"},
 {84,85.45,"Bro, where’s my class?"},
 {85.5,86.4,"Which building?"},
 {86.5,88.6,"I don’t know. It says Polytechnic."}
};
static const Cue arrival[]={
 {1,4,"Welcome to Tempe, Arizona."},
 {6,10.5,"They told us college would be the best four years of our lives."},
 {12,14.5,"A place to discover who we are."},
 {15.5,18.5,"A place to make responsible decisions."},
 {20,23,"Roll call starts in ninety seconds."},
 {24,26.5,"Murdock Lecture Hall."},
 {27,28.5,"Good luck."}
};
static void slug(double t) {
  double a=windowAt(t,1.5,4.5,.26,.22);if(a<=0)return;
  CGContextSaveGState(ctx);CGContextSetAlpha(ctx,a);
  softShade(145,748,700,155,color(0x251123,.72));
  double y=8*(1-a);
  box(104,701+y,49,3,color(0xffc46c));
  label("TEMPE, ARIZONA",104,754+y,demi,36,2,color(0xffedcd),false,true);
  label("ARIZONA STATE UNIVERSITY",105,785+y,demi,18,2.4,color(0xffda93),false,true);
  CGContextRestoreGState(ctx);
}
static void card(const char* text,double a,double t,double size) {
  if(a<=0)return;
  CGContextSaveGState(ctx);CGContextSetAlpha(ctx,a);
  double w=min(1660.,measure(text,heavy,size,1)+110);
  double baseline=t<24?.755:t<60?.52:t<69?.765:t<71?.325:.535;
  double y=H*baseline+24*(1-a), x=(W-w)/2;
  softShade(W/2.,y-30,w*.76,175,color(0x250d22,.84));
  double rule=w*(.75+.25*a);
  line((W-rule)/2,y+28,(W+rule)/2,y+28,2,color(0xffc15d,.94));
  box(x,y+24,12,8,color(0xffc15d));
  box(x+w-12,y+24,12,8,color(0xffc15d));
  label(text,W/2.,y,heavy,size,1,color(0xffdf94),true,true);
  CGContextRestoreGState(ctx);
}
struct Person {double a,b;const char* first;const char* last;const char* line;};
static const Person people[]={
 {48,50,"THE FRAT","LEGEND","Bro, I know a guy."},
 {50,52,"THE GYM","MOGGER","Rest days are a social construct."},
 {52,54,"THE STUDY","GREMLIN","I haven’t seen sunlight since midterms."},
 {54,56,"THE SCOOTER","MENACE","Pedestrians are just side quests."},
 {56,58,"THE CLUB","PRESIDENT","Have you considered joining our Discord?"},
 {58,60,"THE MOONWALK","GUY",nullptr},
 {60,63,"PRESIDENT","MAX STERLING","We take campus discipline very seriously."}
};
static void person(const Person& p,double t) {
  double a=windowAt(t,p.a,p.b,.18,.14);if(a<=0)return;
  int role=(int)(&p-people);
  const unsigned accents[]={0xffc46c,0xffa260,0xf5b875,0xffcf75,0xf3ad79,0xffd994,0xf3bc68};
  Color accent=color(accents[role]);
  CGContextSaveGState(ctx);CGContextSetAlpha(ctx,a);
  CGContextTranslateCTM(ctx,-(24+role*3)*(1-a),0);
  softShade(180,480,690,290,color(0x2b1126,.84));
  box(96,340,5,235+role*6,accent);
  line(114,343,180+role*5,343,2,accent);
  label(p.first,116,449,demi,36,3,accent,false,true);
  label(p.last,112,540,heavy,82,1,color(0xffeed2),false,true);
  line(115,572,355+role*12,572,1,accent);
  for(int i=0;i<=role;i++)line(119+i*11,585,123+i*11,579,1,accent);
  CGContextRestoreGState(ctx);
  if(p.line)subtitles(p.line,a);
}
static const Cue cards[]={
 {21.5,23,"WELCOME TO TEMPE."},
 {26,28,"WHERE ANYTHING CAN HAPPEN."},
 {64,65,"EXPLORE."},{65.5,66.5,"COMPETE."},
 {67,68.5,"MAKE FRIENDS."},{69,70.5,"LOSE AURA."},
 {72,73.5,"BECOME A LEGEND."}
};
static void aura(double t,double a,double b,const char* s,bool positive) {
  double v=windowAt(t,a,b,.10,.12);if(v<=0)return;
  CGContextSaveGState(ctx);CGContextSetAlpha(ctx,v);
  double y=695+12*(1-v);
  box(815,y-35,290,50,color(0x321225,.78));
  label(s,960,y,demi,27,2,color(positive?0xffd477:0xffa09a),true,true);
  CGContextRestoreGState(ctx);
}
static void chapter(double t) {
  double a=windowAt(t,26,29.6,.24,.23);if(a<=0)return;
  CGContextSaveGState(ctx);CGContextSetAlpha(ctx,a);
  softShade(130,182,660,160,color(0x291126,.78));
  box(102,112,42,3,color(0xffc16e));
  label("CHAPTER 01",102,150,demi,19,3,color(0xffcc80),false,true);
  label("THE 8 AM INCIDENT",100,210,heavy,48,1,color(0xffefd4),false,true);
  CGContextRestoreGState(ctx);
}
static void letterbox(double amount) {
  if(amount<=0)return;
  double h=44*amount;
  box(0,0,W,h,color(0));box(0,H-h,W,h,color(0));
  CGContextSaveGState(ctx);CGContextSetAlpha(ctx,amount);
  label("© OpenStreetMap contributors",55,H-14,demi,14,.15,color(0xb2a8a7));
  CGContextRestoreGState(ctx);
}
static void engineCredit(double t,bool vertical) {
  double a=vertical?windowAt(t,0,2,.12,.18):windowAt(t,1.7,5,.2,.2);
  if(a<=0)return;
  CGContextSaveGState(ctx);CGContextSetAlpha(ctx,a);
  const char* text="GAME ENGINE CINEMATIC";
  if(vertical){
    softShade(810,1830,330,90,color(0x211021,.82));
    double width=measure(text,demi,24,1.5);
    label(text,W-62-width,1845,demi,24,1.5,color(0xffe4b3),false,true);
  }else{
    double width=measure(text,demi,16,1.3);
    label(text,W-55-width,H-14,demi,16,1.3,color(0xe4c79b));
  }
  CGContextRestoreGState(ctx);
}
static void teaser(double t) {
  if(t>=11)return;
  label("© OpenStreetMap contributors",43,1889,demi,16,.17,color(0xffefd4),false,true);
  engineCredit(t,true);
  // The field shot carries the sole teaser caption. The final title is untouched.
  if(t<4||t>=5)return;
  double a=windowAt(t,4,5,.12,.12);
  CGContextSaveGState(ctx);CGContextSetAlpha(ctx,a);
  double y=1290+15*(1-a);
  softShade(W/2.,y-24,540,142,color(0x270e25,.88));
  label("WELCOME TO TEMPE.",W/2.,y,heavy,78,1,color(0xffdf94),true,true);
  double w=360*(.7+.3*a);
  line((W-w)/2,y+25,(W+w)/2,y+25,3,color(0xffc15d));
  CGContextRestoreGState(ctx);
}
#include "student.h"
#include "first.h"
static void decorate(double t,const string& mode) {
  if(mode=="first"){firstPeriod(lround(t*FPS));return;}
  if(mode=="teaser"){teaser(t);return;}
  bool student=mode=="student"||mode=="proof";
  bool trailer=mode=="trailer"||student;
  // The supplied title plate already contains its own finished artwork.
  if(trailer&&t>=78&&t<84)return;
  letterbox(trailer?1:1-ease(28,30,t));
  if(trailer||mode=="intro")engineCredit(t,false);
  if(trailer){
    if(student)studentText(lround(t*FPS));
    else {
    slug(t);
    for(auto &q:dialogue)if(t>=q.a&&t<q.b)subtitles(q.text,windowAt(t,q.a,q.b,.13,.14));
    for(auto &p:people)if(t>=p.a&&t<p.b)person(p,t);
    for(auto &q:cards)if(t>=q.a&&t<q.b){
      double a=windowAt(t,q.a,q.b,.14,.14);
      card(q.text,a,t,q.a<30?116:132);
    }
    aura(t,68.35,68.95,"+200 AURA",true);
    aura(t,70,71,"−150 AURA",false);
    }
    double black=0;
    if(t<1.53)black=1-ease(.33,1.53,t);
    if(t>=14.5&&t<15.15)black=max(black, t<14.78?ease(14.5,14.78,t):1-ease(14.78,15.15,t));
    if(t>=77.9-5./FPS&&t<78)black=max(black,ease(77.9-5./FPS,77.9,t));
    if(t>=89.54)black=max(black,ease(89.54,89.84,t));
    fadeLayer(black);
  }else{
    if(mode=="intro")for(auto &q:arrival)if(t>=q.a&&t<q.b)subtitles(q.text,windowAt(t,q.a,q.b,.16,.16));
    if(mode=="intro")chapter(t);
    fadeLayer(1-ease(0,.5,t));
  }
}
int main(int argc,char** argv) {
  string mode=argc>1?argv[1]:"trailer";
  if(mode!="first"&&mode!="student"&&mode!="proof"&&mode!="trailer"&&mode!="intro"&&mode!="clean"&&mode!="teaser"){
    fprintf(stderr,"Usage: overlay trailer|intro|clean|teaser [offsetFrame] < input.bgra > output.bgra\n");return 1;
  }
  if(mode=="teaser"){W=1080;H=1920;}
  // Layout coordinates stay in design units. Render vector type directly at master resolution.
  const int scale=(argc>3 && !strcmp(argv[3],"uhd") && mode!="teaser")?2:1;
  const size_t BYTES=(size_t)W*H*4*scale*scale;
  char* end=nullptr;long long frame=argc>2?strtoll(argv[2],&end,10):0;
  if(frame<0||(argc>2&&(!end||*end))){fprintf(stderr,"Invalid offsetFrame\n");return 1;}
  vector<unsigned char> data(BYTES);
  space=CGColorSpaceCreateDeviceRGB();
  ctx=CGBitmapContextCreate(data.data(),W*scale,H*scale,8,W*scale*4,space,kCGImageAlphaPremultipliedFirst|kCGBitmapByteOrder32Little);
  if(!ctx){fprintf(stderr,"Cannot create bitmap context\n");return 2;}
  auto emit=[&](int sourceFrame) {
    if(mode=="student"||mode=="proof")punchCut(data.data(),W*scale,H*scale,sourceFrame);
    CGContextSaveGState(ctx);
    CGContextTranslateCTM(ctx,0,H*scale);CGContextScaleCTM(ctx,scale,-scale);
    decorate(frame/(double)FPS,mode);
    CGContextRestoreGState(ctx);CGContextFlush(ctx);
    if(fwrite(data.data(),1,BYTES,stdout)!=BYTES)exit(4);
    frame++;
  };
  if(mode=="student"){
    // The source shots contain 24 samples per second. Re-time each one in
    // isolation so no temporal weighting ever crosses a camera cut.
    vector<unsigned char> prev(BYTES),current(BYTES);
    for(auto &q:reel){
      if(frame!=q.start)return 5;
      int nextFrame=0;
      for(int i=0;i<q.length;i++){
        if(fread(current.data(),1,BYTES,stdin)!=BYTES){fprintf(stderr,"Short source at %d\n",q.from+i);return 3;}
        while(nextFrame<q.duration){
          const int d=q.duration-1,k=nextFrame*(q.length-1);
          if(k>i*d)break;
          int weight=i*d-k;
          if(weight==0)memcpy(data.data(),current.data(),BYTES);
          else{
            const unsigned short a=lround(weight*256./d),b=256-a;
            const auto *p=prev.data(),*c=current.data();
            auto *out=data.data();
            for(size_t j=0;j<BYTES;j++)out[j]=(a*p[j]+b*c[j]+128)>>8;
          }
          emit(q.from+(k+d/2)/d);
          nextFrame++;
        }
        swap(current,prev);
      }
    }
    if(frame!=2160||fgetc(stdin)!=EOF)return 6;
  }else while(true){
    size_t n=0;
    while(n<BYTES){size_t k=fread(data.data()+n,1,BYTES-n,stdin);if(!k)break;n+=k;}
    if(n==0&&feof(stdin))break;
    if(n!=BYTES){fprintf(stderr,"Incomplete BGRA frame\n");return 3;}
    emit((int)frame);
  }
  fflush(stdout);CGContextRelease(ctx);CGColorSpaceRelease(space);
  for(auto &f:fonts)CFRelease(f.second);
  return 0;
}
