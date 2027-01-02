// Desert sky, soft shadow filtering, proximity occlusion, lens focus and final grading.
vector<V> film;
inline float n1(float x){int k=floorf(x);float u=x-k;u=u*u*(3-2*u);return rnd(k)*(1-u)+rnd(k+1)*u;}
inline float n2(float x,float y){int i=floorf(y);float k=y-i;k=k*k*(3-2*k);return n1(x+i*139)*(1-k)+n1(x+(i+1)*139)*k;}
inline V sky(V ray){
 const float g=simd_dot(ray,sun),a=ray.y,px=(ray.x*.78f+ray.z*.47f)/(max(.03f,a)+.7f),p=ray.x*2.9f+ray.z*2.6f;
 float h=sat(a*1.8f),ring=sat((g-.78f)*4.55f),sunD=1-g;
 V horizon=mix(V{.87,.85,.73},V{1.35,.52,.14},amber),zenith=mix(V{.064,.248,.54},V{.065,.155,.369},amber);
 V c=mix(horizon,zenith,sqrtf(h));
 float cloud=sat((n2(px*4+clockTime*.003f,ray.y*15+ray.z*3)*.60f+n2(px*11,a*32)*.23f+n2(px*31,a*70)*.17f-.51f)*4.1f);
 c=mix(c,mix(V{1,.95,.89},V{1,.38,.166},amber),cloud*.53f*sat(4*a));
 c+=V{1,.61,.219}*(.43f*sq(ring)+.00136f/(.001f+fabsf(sunD)));
 if(sunD<.00073f)c+=V{6,5.8,4.6}*sat((.00073f-sunD)*35000);
 V mid=mix(V{.22,.283,.378},V{.43,.16,.143},amber);
 for(int i=0;i<3;i++){
  float q=p+4.82f*i;
  float mound=.014f*(1-i)+.055f*n1(q*1.7f)+.029f*n1(q*4)+.012f*n1(q*13)+.005f*n1(q*46)+.002f*n1(q*110);
  if(a<mound-.014f*i)c=mix(horizon,mid,.44f+i*.21f)*(1-.12f*i);
 }
 if(a<-.02)c=mix(c,mid*.74f,sat((-a-.02f)*15));
 V night=mix(V{.164,.061,.15},V{.008,.014,.052},sat(3.25f*a));
 if(a<.055)night*=.42f;
 float st=rnd((int(ray.x*1243)+int(ray.y*1243)*7527+int(ray.z*1243)*131));
 if(st>.99915f&&a>.087f)night+=V{.7,.82,1}*(st-.99915f)*830.f;
 return mix(night,c,day);
}
inline float lit(V p,V n){
 auto q=shadowUV(p+n*(.75f/sunScale));int x=q.x,y=q.y;
 if(x<2||x>=S-2||y<2||y>=S-2)return .83f;
 float z=q.z+(.68f+1.55f*(1-fabsf(simd_dot(n,sun))))/sunScale;
 auto t=&shade[y*S+x];float sum=0;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)sum+=float(z>=t[j*S+i]);
 return sum*(1.f/9);
}
inline V illuminate(int x,int y,const Pixel&p,V ray){
 V d=norm(ray);if(p.iz==0)return sky(d);
 float dist=1.f/p.iz;V pt=cam+ray*dist;V n=norm(p.normal);
 if(simd_dot(n,d)>0)n=-n;
 const bool hero=p.flags&4;
 float nl=simd_dot(n,sun),visibility=lit(pt,n),ndl=max(0.f,nl),angle=sat(1+simd_dot(d,n)),upward=.6f+.4f*n.y;
 float occ=0;int step=clamp(int(focal*.26f/dist),2,19);
 for(int k:{-step,step,-step*W,step*W,-step*W-step,step*W+step,-step*W+step,step*W-step}){
  int at=W*y+x+k;if(at<0||at>=W*H)continue;
  float dz=pixels[at].iz*dist-1;occ+=sat((dz-.012f)*17)*sat(1-dz*1.56f);
 }
 float ao=1-.066f*occ;
 V key=mix(V{1.29,1.13,.946},V{1.98,1.12,.47},amber),fill=mix(V{.31,.41,.56},V{.29,.329,.42},amber);
 V litcol=(fill*(upward*.84f+.28f)+key*(visibility*ndl+.074f)+V{.138,.083,.04}*(1-upward));
 V night=V{.083,.105,.264}*(.6f+.56f*upward)+V{1,.34,.103}*(.28f*sat(.42f+.4f*sinf(pt.x*.35f)+.28f*sinf(pt.z*.48f))*(1+n.y*.2f))+V{.19,.22,.48}*(visibility*ndl);
 if(hero){
  // Keep natural contrast on the students even when the face is backlit.
  litcol*=.81f;
  litcol+=V{.16,.142,.135}*sat(.55f+.5f*n.y+.4f*simd_dot(n,R))+V{1.05,.72,.43}*sq(angle)*(.27f+visibility*.56f);
  night+=V{.22,.18,.27}+V{.65,.37,.78}*sq(angle);
  if(p.flags&Skin){
   // A soft, camera-left bounce keeps faces readable in the shade of the palms.
   float bounce=sat(simd_dot(n,norm(U*.60f-R*.94f-d))+.10f);
   litcol=litcol*.81f+V{.49,.405,.36}*bounce;
   night+=V{.192,.135,.109}*bounce;
  }
 }
 auto c=p.color*mix(night,litcol,day);
 if(hero) {
   const float spec=sat(simd_dot(n,norm(sun-d)));
   c+=key*(powf(spec,32)*.042f*day*visibility);
   float rim=powf(sat(simd_dot(n,norm(U*.4f+R*.52f-d))),18.f);
   c+=V{.019,.018,.016}*rim;
   if(p.flags&Eye){
     float glint=sat(simd_dot(n,norm(U*.46f-R*.30f-d)));
     c+=V{.60,.65,.70}*powf(glint,140);
   }
 }
 if(p.flags&2)c+=p.color*(.29f+1.52f*(1-day));
 if(p.flags&16){
  float l=rnd(int(floorf((pt.x+pt.z)*.46f))+71*int(floorf(pt.y*.33f)));
  auto glass=mix(V{.14,.27,.362},V{.79,.343,.176},amber);
  c+=glass*(.12f+.29f*angle+.07f*l)*day;
  if(l>.426f)c+=V{1,.539,.169}*sq(l)*1.28f*(1-day);
 }
 if(p.flags&32){
  float w=(n2(pt.x*.31f+clockTime*.65f,pt.z*.86f)+n2(pt.z*.72f-clockTime*.5f,pt.x*.95f)-1)*.09f;
  V bounce=norm(vec(d.x+w,-d.y+w,d.z));
  c=mix(c*V{.37,.94,1.03},sky(bounce),.13f+.73f*sq(angle));
 }
 if(p.flags&64){
   float tex=n2(pt.x*5,pt.z*5)-.5f;
   c*=1+tex*.15f;
 }
 c*=ao;
 float g=sat(simd_dot(d,sun));
 float m=sat(dist*haze);m=m*(1.26f-.39f*m);
 V fog=mix(V{.083,.052,.135},mix(V{.694,.699,.755},V{.955,.61,.369},amber),day);
 c=mix(c,fog,m)+V{1,.62,.31}*day*powf(g,14)*(.021f+.075f*amber);
 if(dist>distanceLimit*.66f)c=mix(c,sky(d),sat((dist/distanceLimit-.66f)*3.45f));
 return c;
}
inline V tonemap(V x){
 x=simd_max(V{},x);
 V y=x*(x*1.94f+.133f)/(x*(x*1.78f+.73f)+.196f);
 return 1.f/simd_rsqrt(simd_max(y,V{.00001,.00001,.00001}));
}
const V2 aperture[12]={{.48,.13},{-.46,-.14},{.10,-.43},{-.02,.43},{.94,.1},{-.96,-.15},{.04,.99},{.04,-.96},{.61,.69},{-.56,-.67},{-.64,.69},{.63,-.61}};
void finishFrame(byte8*out,float*overlay,int num){
 film.resize(W*H);float boost=exposure*(1+.08f*amber);
 auto direction=[](int x,int y){return F+(R*(x+.5f-W*.5f)-U*(y+.5f-H*.5f))/focal;};
 parallel(H,[&](int y){
  for(int x=0;x<W;x++){int i=y*W+x;film[i]=illuminate(x,y,pixels[i],direction(x,y));}
 });
 auto s=project(cam+sun*1000.f);
 float flare=(s.z>0&&s.x>=0&&s.x<W&&s.y>=0&&s.y<H&&pixels[int(s.y)*W+int(s.x)].iz==0)?day:0;
 parallel(H,[&](int y){
  for(int x=0;x<W;x++){
   int i=y*W+x;V c=film[i];float z=pixels[i].iz;
   float radius=sat(fabsf(1.f-z*focusDist)*1.45f)*blur*(H/1080.f);
   if(radius>.58f){
    float total=1;
    for(auto tap:aperture){
     int v=clamp(int(y+tap.y*radius+.5f),0,H-1)*W+clamp(int(x+tap.x*radius+.5f),0,W-1);
     if(pixels[v].iz>z*1.04f&&fabsf(1-pixels[v].iz*focusDist)<.25f)continue;
     total++;c+=film[v];
    }
    c/=total;
   }
   float u=(x-W*.5f)/W,v=(y-H*.5f)/H;
   float un=1-(u*u+v*v)*.72f;
   c*=boost*un;
   if(flare>0){
    float k=(x-s.x)/H,h=(y-s.y)/H;
    c+=V{1,.505,.196}*flare*(.00138f/(k*k+h*h+.0022f)+.14f*sat(1-fabsf(h)*300)*sat(1-fabsf(k)*2));
   }
   c=tonemap(c);
   float l=simd_dot(c,V{.247,.637,.116});
   c=mix(V{l,l,l},c,.955f);c=c*V{1.056,1.013,.996}+V{-.046,-.034,-.017};
   c+=V{.02,.025,.061}*sq(1-l);
   if(fx>0)c=mix(c,V{.84,.91,1.03},fx);
   for(int j=0;j<num;j++){
    auto p=overlay+j*6;float d=sq((x-p[0])/p[2])+sq((y-p[1])/p[2]);
    if(d<16)c+=read3(p+3)*sq(1/(1+d));
   }
   float grain=(rnd(i+int(10000*clockTime)*581u)-.5f)*.016f;
   auto o=out+4*i;o[0]=byte8(sat(c.z+grain)*255+.5f);o[1]=byte8(sat(c.y+grain)*255+.5f);o[2]=byte8(sat(c.x+grain)*255+.5f);o[3]=255;
  }
 });
}
