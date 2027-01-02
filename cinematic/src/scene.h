#define FILM
#include <simd/simd.h>
using V=simd_float3; using V2=simd_float2; using V4=simd_float4;
inline V vec(float x,float y,float z){return V{x,y,z};}
inline V read3(float*p){return V{p[0],p[1],p[2]};}
inline V norm(V a){return a*simd_rsqrt(simd_dot(a,a)+1e-20f);}
inline float sat(float x){return min(1.f,max(0.f,x));}
inline float sq(float x){return x*x;}
inline V mix(V a,V b,float t){return a+(b-a)*t;}
inline V transform(const float*m,V p){return V{m[0],m[1],m[2]}*p.x+V{m[4],m[5],m[6]}*p.y+V{m[8],m[9],m[10]}*p.z;}
inline V mul(const float*m,V p){return transform(m,p)+V{m[12],m[13],m[14]};}
inline unsigned hash32(unsigned x){x^=x>>16;x*=0x7feb352d;x^=x>>15;x*=0x846ca68b;return x^(x>>16);}
inline float rnd(unsigned x){return hash32(x)*(1.f/4294967296.f);}
template<class F>void parallel(int rows,F f){dispatch_apply_f(rows,dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),&f,[](void*p,size_t k){(*static_cast<F*>(p))((int)k);});}
struct Tex{
 int w,h;bool flip,repeat;byte8*data;
 inline const byte8*get(float u,float v)const{
  if(repeat){u-=floorf(u);v-=floorf(v);}
  if(flip)v=1.f-v;
  return data+4*(min(w-1,max(0,int(u*w)))+min(h-1,max(0,int(v*h)))*w);
 }
};
vector<Tex> textures;
METHOD(texture)
 textures.push_back({int(a.d(1)),int(a.d(2)),a.d(3)>0,a.d(4)>0,a.ptr<byte8>(0)});return a.num(textures.size());
END
struct Vertex{V p,c,n;V2 uv;};
enum { Skin=256, Eye=512, Shirt=1024, Everyday=2048 };
struct Face{int x,y,z,material;};
struct Object{
 int first,last,tex,flags;V center;float radius;
};
struct Batch{
 vector<Vertex> v;vector<Face> f;vector<Object> objects;
 void clear(){v.clear();f.clear();objects.clear();}
};
Batch world,action;
V focus,sun,side,up,cam,F,R,U; float day,amber,distanceLimit,shadeWidth,clockTime,focusDist,blur,exposure,haze,fx;
V sunUp,sunR;
constexpr int S=2304;
vector<float> shade(S*S),baseShade(S*S);
float sunScale;
inline V shadowUV(V p){V off=p-focus;return V{S*.5f+simd_dot(off,sunR)*sunScale,S*.5f+simd_dot(off,sunUp)*sunScale,simd_dot(off,sun)};}
METHOD(reset)
 action.clear();
 if(a.n>0){
 world.clear();textures.clear();
 auto v=a.ptr<float>(0);focus=read3(v);sun=norm(read3(v+3));distanceLimit=v[6];shadeWidth=v[7];day=v[8];amber=v[9];haze=v[10];exposure=v[11];
 sunR=norm(simd_cross(sun,V{0,1,0}));sunUp=simd_cross(sunR,sun);sunScale=S/shadeWidth;
 }
END
// Bake transformed meshes once per setup. Actor vertices use the same bone palette and face morphs as Three.
METHOD(shape)
 auto spec=a.ptr<float>(0),matrix=a.ptr<float>(1),pos=a.ptr<float>(2),nor=a.ptr<float>(3),col=a.ptr<float>(4),uv=a.ptr<float>(5);
 auto ix=a.ptr<unsigned>(6);auto skin=a.ptr<float>(7);auto rig=a.ptr<float>(8);auto morph=a.ptr<float>(9);auto outfit=a.ptr<float>(10);auto masks=a.ptr<float>(11);
 int nv=spec[0],nt=spec[1],nm=spec[2],textureId=spec[3],flags=spec[4];bool moving=spec[5];auto &b=moving?action:world;
 V color=read3(spec+6);V bound=read3(spec+9);
 for(int k=0;k<nm;k++){
  auto m=matrix+19*k;
  if(!moving&&simd_distance(mul(m,bound),focus)>distanceLimit+spec[12]*sqrtf(max({sq(m[0])+sq(m[1])+sq(m[2]),sq(m[4])+sq(m[5])+sq(m[6]),sq(m[8])+sq(m[9])+sq(m[10])})))continue;
  V tint=color*read3(m+16);
  V ta=read3(m),tb=read3(m+4),tc=read3(m+8);
  ta/=max(1e-9f,simd_dot(ta,ta));tb/=max(1e-9f,simd_dot(tb,tb));tc/=max(1e-9f,simd_dot(tc,tc));
  int start=b.v.size();
  for(int i=0;i<nv;i++){
   V p=read3(pos+i*3),n=nor?read3(nor+i*3):V{0,1,0},c=col?read3(col+i*3)*tint:tint;
   V2 tex=uv?V2{uv[2*i],uv[2*i+1]}:V2{0,0};
   if(outfit&&masks){
    const int t=int(masks[3*i]);c*=read3(outfit+3*min(t,8));
    c*=(flags&128)?masks[i*3+1]:(.48f+.52f*masks[i*3+1]);
    if(t==4&&outfit[30]>.5f&&p.y>outfit[27]+outfit[28]*(p.z-outfit[29]))c.x=-1;
    if(t==2)c*=1-.82f*masks[i*3+2];
    if(t==0&&!(flags&128)){
     V d=norm(p-read3(outfit+(p.x>0?31:34)));
     tex=V2{d.x,d.y}/max(.2f,d.z+.25f)-V2{outfit[37],outfit[38]};c=V{1,-1,1};
    }
   }
   if(morph)for(int j=0;j<int(spec[13]);j++)p+=read3(morph+(nv*j+i)*3)*spec[14+j];
   if(skin&&rig){
    auto s=skin+i*8;V q={},l={};
    for(int j=0;j<4;j++)if(s[j+4]>0){auto r=rig+int(s[j])*16;q+=mul(r,p)*s[j+4];l+=transform(r,n)*s[j+4];}
    p=q;n=norm(l);
   }else{p=mul(m,p);n=norm(ta*n.x+tb*n.y+tc*n.z);}
   b.v.push_back({p,c,n,tex});
  }
  int faceStart=b.f.size();V lo=V{1e9,1e9,1e9},hi=-lo;
  for(int i=0;i<nt;i++){
   int j=i*3;
   int x=start+(ix?ix[j]:j),y=start+(ix?ix[j+1]:j+1),z=start+(ix?ix[j+2]:j+2);
   auto &v=b.v;V p=v[x].p,q=v[y].p,r=v[z].p;
   bool valid=(v[x].c.x>=0 && v[y].c.x>=0 && v[z].c.x>=0);
   if(valid&& (moving||simd_length_squared((p+q+r)*(1.f/3)-focus)<distanceLimit*distanceLimit||simd_length_squared(p-q)>6400)){
    const int slot=outfit&&masks?int(masks[3*(x-start)]):-1;
    b.f.push_back({x,y,z,slot==2?Skin:slot==0?Eye:slot==1?Shirt:0});lo=simd_min(lo,simd_min(p,simd_min(q,r)));hi=simd_max(hi,simd_max(p,simd_max(q,r)));
   }
   if(i==nt-1||b.f.size()-faceStart>=144){
    if(faceStart<b.f.size())b.objects.push_back({faceStart,(int)b.f.size(),textureId,flags,(lo+hi)*.5f,simd_distance(hi,lo)*.5f});
    faceStart=b.f.size();lo=V{1e9,1e9,1e9};hi=-lo;
   }
  }
 }
END
struct Screen{float x,y,z;};
struct Material{int tex,flags;};
struct Pixel{float iz=0;int flags;V color,normal;};
int W,H;float focal;
vector<Pixel> pixels;
inline Screen project(V p){
 V d=p-cam;float z=simd_dot(d,F),s=focal/max(.025f,z);
 return {W*.5f+simd_dot(d,R)*s,H*.5f-simd_dot(d,U)*s,z};
}
inline Screen lightProject(V p){V q=shadowUV(p);return {q.x,q.y,q.z};}
template<bool shadow>inline void triangle(const Vertex&a,const Vertex&b,const Vertex&c,Screen p,Screen q,Screen r,Material mat){
 const int w=shadow?S:W,h=shadow?S:H;
 const auto [xmin,xmax]=minmax({p.x,q.x,r.x});const auto [ymin,ymax]=minmax({p.y,q.y,r.y});
 if(xmin>=w||xmax<0||ymin>=h||ymax<0)return;
 float u=q.x-p.x,v=q.y-p.y,s=r.x-p.x,t=r.y-p.y,D=u*t-v*s;
 if(fabsf(D)<(shadow?.12f:.045f))return;
 int x0=max(0,int(ceilf(xmin-.5f))),x1=min(w-1,int(xmax-.5f)),y0=max(0,int(ceilf(ymin-.5f))),y1=min(h-1,int(ymax-.5f));
 float dx=t/D,dy=-s/D,ex=-v/D,ey=u/D;
 float iz0=shadow?p.z:1.f/p.z,iz1=shadow?q.z:1.f/q.z,iz2=shadow?r.z:1.f/r.z;
 const Tex* tex=mat.tex?&textures[mat.tex-1]:nullptr;bool eye=a.c.y<0;
 for(int y=y0;y<=y1;y++){
  float j=(x0+.5f-p.x)*dx+(y+.5f-p.y)*dy,k=(x0+.5f-p.x)*ex+(y+.5f-p.y)*ey;
  for(int x=x0;x<=x1;x++,j+=dx,k+=ex){
   float i=1.f-j-k;if(min(i,min(j,k))<-.00003f)continue;
   int pix=y*w+x;float z=i*iz0+j*iz1+k*iz2;
   if(shadow){if(z<shade[pix])continue;
    if(tex&&(mat.flags&1)){auto uv=a.uv*i+b.uv*j+c.uv*k;if(tex->get(uv.x,uv.y)[3]<100)continue;}
    shade[pix]=z;continue;
   }
   auto& dst=pixels[pix];if(z<=dst.iz)continue;
   float w1=j*iz1/z,w2=k*iz2/z,w0=1-w1-w2;
   V color=a.c*w0+b.c*w1+c.c*w2;int flags=mat.flags;
   if(tex||eye){
    auto uv=a.uv*w0+b.uv*w1+c.uv*w2;
    if(eye){float d=simd_length(uv);color=d>.44f?V{.93f,.90f,.84f}:d>.19f?V{.109f,.039f,.014f}:V{.006f,.004f,.005f};if(simd_length(uv-V2{-.13,.16})<.083f)color=V{2,2,2};}
    else{
     auto f=tex->get(uv.x,uv.y);if((flags&1)&&f[3]<84)continue;
     V sample=V{float(f[2]),float(f[1]),float(f[0])}*(1.f/255);
     if((flags&Shirt)&&max({sample.x,sample.y,sample.z})-min({sample.x,sample.y,sample.z})>.17f){
       if(flags&Everyday)sample=V{.8f,.8f,.8f};
       else color=V{1,1,1};
     }
     if(flags&128){
       float l=simd_dot(sample,V{.24,.65,.11});
       sample=mix(V{l,l,l},sample,flags&Eye?.46f:.92f);
       if(flags&Eye)color*=.91f;
     }
     color*=sample*sample;
     if((flags&8)&&f[3]<210&&f[3]>28){color=V{.13,.23,.32};flags|=16;}
    }
   }
   dst.iz=z;dst.color=color;dst.normal=a.n*w0+b.n*w1+c.n*w2;dst.flags=flags;
  }
 }
}
void clip(const Vertex&a,const Vertex&b,const Vertex&c,Screen p,Screen q,Screen r,Material m){
 if(max({p.z,q.z,r.z})<=.04f)return;
 const Vertex*v[3]={&a,&b,&c};float z[3]={p.z,q.z,r.z};Vertex out[5];int count=0;
 for(int i=0;i<3;i++){
  int j=(i+1)%3;auto &h=*v[i],&k=*v[j];
  if(z[i]>.04f)out[count++]=h;
  if((z[i]>.04f)!=(z[j]>.04f)){float f=(.04f-z[i])/(z[j]-z[i]);out[count++]={mix(h.p,k.p,f),mix(h.c,k.c,f),mix(h.n,k.n,f),h.uv+(k.uv-h.uv)*f};}
 }
 for(int i=1;i+1<count;i++)triangle<false>(out[0],out[i],out[i+1],project(out[0].p),project(out[i].p),project(out[i+1].p),m);
}
template<bool shadow>void raster(const Batch& b){
 float rx=W*.5f/focal,ry=H*.5f/focal,xr=sqrtf(1+rx*rx),yr=sqrtf(1+ry*ry);
 for(const auto&o:b.objects){
  if(shadow){
   V q=shadowUV(o.center);float d=o.radius*sunScale;
   if(q.x+d<0||q.y+d<0||q.x-d>S||q.y-d>S||o.flags&32)continue;
  }else{
   V q=o.center-cam;float z=simd_dot(q,F);
   if(z+o.radius<=.04f||fabsf(simd_dot(q,R))>z*rx+xr*o.radius||fabsf(simd_dot(q,U))>z*ry+yr*o.radius)continue;
  }
  for(int k=o.first;k<o.last;k++){
   auto f=b.f[k];auto &a=b.v[f.x],&l=b.v[f.y],&r=b.v[f.z];Material m{o.tex,o.flags|f.material};
   if(shadow)triangle<true>(a,l,r,lightProject(a.p),lightProject(l.p),lightProject(r.p),m);
   else{
    Screen s=project(a.p),t=project(l.p),u=project(r.p);
    if(min({s.z,t.z,u.z})<=.04f)clip(a,l,r,s,t,u,m);
    else triangle<false>(a,l,r,s,t,u,m);
   }
  }
 }
}
METHOD(castShadow)
 fill(shade.begin(),shade.end(),-1e6f);raster<true>(world);baseShade=shade;
 return a.num(world.f.size());
END
#include "light.h"
METHOD(render)
 auto spec=a.ptr<float>(0);W=spec[0];H=spec[1];cam=read3(spec+2);F=norm(read3(spec+5)-cam);R=norm(simd_cross(F,V{0,1,0}));U=simd_cross(R,F);
 float roll=spec[9];R=R*cosf(roll)+U*sinf(roll);U=simd_cross(R,F);
 focal=.5f*H/tanf(spec[8]*float(M_PI/360));clockTime=spec[10];focusDist=spec[11];blur=spec[12];fx=spec[13];
 pixels.resize(W*H);parallel(H,[&](int y){for(int x=0;x<W;x++)pixels[y*W+x].iz=0;});
 shade=baseShade;raster<true>(action);raster<false>(action);raster<false>(world);
 finishFrame(a.ptr<byte8>(1),a.ptr<float>(2),int(a.d(3)));
END
