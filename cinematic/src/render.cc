// Offline adapter for Three's buffers. The film runs without a window or a display driver.
#include <node_api.h>
#include <cairo/cairo.h>
#include <webp/decode.h>
#include <turbojpeg.h>
#include <CoreGraphics/CoreGraphics.h>
#include <CoreText/CoreText.h>
#include <dispatch/dispatch.h>
#include <array>
#include <vector>
#include <string>
#include <algorithm>
#include <cstdio>
#include <cmath>
#include <cstdint>
using namespace std;
using byte8=unsigned char;
struct Args{
 napi_env env; napi_value v[24]={},ret; size_t n=24;
 Args(napi_env e,napi_callback_info info):env(e){napi_get_cb_info(e,info,&n,v,0,0);napi_get_undefined(e,&ret);}
 double d(int i){double f=0; if(v[i])napi_get_value_double(env,v[i],&f);return f;}
 string str(int i){char s[1024]={};size_t z;napi_get_value_string_utf8(env,v[i],s,1024,&z);return s;}
 template<typename T>T* ptr(int i,size_t*len=nullptr){void* p=nullptr;size_t z=0;if(v[i])napi_get_typedarray_info(env,v[i],0,&z,&p,0,0);if(len)*len=z;return (T*)p;}
 napi_value num(double x){napi_create_double(env,x,&ret);return ret;}
};
#define METHOD(f) napi_value f(napi_env e,napi_callback_info info){Args a(e,info);
#define END return a.ret;}
static auto buf(napi_env e,int w,int h,byte8**ptr){napi_value r;napi_create_buffer(e,8+size_t(w)*h*4,(void**)ptr,&r);((int*)*ptr)[0]=w;((int*)*ptr)[1]=h;*ptr+=8;return r;}
METHOD(decode)
 size_t n;auto data=a.ptr<byte8>(0,&n);byte8*p;int w,h;
 if(WebPGetInfo(data,n,&w,&h)){a.ret=buf(e,w,h,&p);WebPDecodeBGRAInto(data,n,p,w*h*4,w*4);}
 else{auto j=tjInitDecompress();int ss,cs;if(tjDecompressHeader3(j,data,n,&w,&h,&ss,&cs)==0){a.ret=buf(e,w,h,&p);tjDecompress2(j,data,n,p,w,0,h,TJPF_BGRA,0);}tjDestroy(j);}
END
// The game's texture painters use a compact subset of the canvas API.
struct Paint{
 cairo_surface_t*s; cairo_t*c;
 Paint(byte8*p,int w,int h){s=cairo_image_surface_create_for_data(p,CAIRO_FORMAT_ARGB32,w,h,w*4);c=cairo_create(s);cairo_set_line_cap(c,CAIRO_LINE_CAP_ROUND);cairo_set_line_join(c,CAIRO_LINE_JOIN_ROUND);}
 ~Paint(){cairo_destroy(c);cairo_surface_destroy(s);}
};
METHOD(canvas)
 auto p=new Paint(a.ptr<byte8>(0),a.d(1),a.d(2));napi_create_external(e,p,[](napi_env,void*p,void*){delete (Paint*)p;},0,&a.ret);
END
METHOD(draw)
 Paint*p; napi_get_value_external(e,a.v[0],(void**)&p);auto c=p->c;int op=a.d(1);double x=a.d(2),y=a.d(3),u=a.d(4),v=a.d(5);
 auto col=[&](int i){auto k=uint32_t(a.d(i));cairo_set_source_rgba(c,(k>>24)/255.,((k>>16)&255)/255.,((k>>8)&255)/255.,(k&255)/255.);};
 switch(op){
 case 0:col(6);cairo_rectangle(c,x,y,u,v);cairo_fill(c);break;
 case 1:cairo_new_path(c);break;
 case 2:cairo_move_to(c,x,y);break;
 case 3:cairo_line_to(c,x,y);break;
 case 4:cairo_close_path(c);break;
 case 5:col(2);cairo_set_fill_rule(c,CAIRO_FILL_RULE_EVEN_ODD);cairo_fill_preserve(c);break;
 case 6:col(2);cairo_set_line_width(c,y);cairo_stroke_preserve(c);break;
 case 7:cairo_save(c);break;case 8:cairo_restore(c);break;case 9:cairo_scale(c,x,y);break;case 10:cairo_translate(c,x,y);break;case 11:cairo_rotate(c,x);break;
 case 12:cairo_arc(c,x,y,u,v,a.d(6));break;
 case 13:{double ox,oy;cairo_get_current_point(c,&ox,&oy);cairo_curve_to(c,(ox+2*x)/3,(oy+2*y)/3,(u+2*x)/3,(v+2*y)/3,u,v);break;}
 case 14:cairo_curve_to(c,x,y,u,v,a.d(6),a.d(7));break;
 case 15:cairo_rectangle(c,x,y,u,v);break;
 case 16:{auto raw=a.ptr<byte8>(6);if(!raw)break;auto img=cairo_image_surface_create_for_data(raw,CAIRO_FORMAT_ARGB32,a.d(7),a.d(8),4*int(a.d(7)));cairo_save(c);cairo_new_path(c);cairo_rectangle(c,x,y,u,v);cairo_clip(c);cairo_translate(c,x,y);cairo_scale(c,u/a.d(11),v/a.d(12));cairo_set_source_surface(c,img,-a.d(9),-a.d(10));cairo_paint(c);cairo_restore(c);cairo_surface_destroy(img);break;}
 case 17:{cairo_save(c);cairo_select_font_face(c,"Arial",CAIRO_FONT_SLANT_NORMAL,CAIRO_FONT_WEIGHT_BOLD);cairo_set_font_size(c,u);cairo_text_extents_t ext;auto str=a.str(6);cairo_text_extents(c,str.c_str(),&ext);col(7);cairo_translate(c,x,y);if(v>0&&ext.width>v)cairo_scale(c,v/ext.width,1);cairo_move_to(c,-a.d(8)*ext.x_advance,0);cairo_show_text(c,str.c_str());cairo_restore(c);break;}
 }
END
#include "scene.h"
NAPI_MODULE_INIT(){
 #define BIND(f) {napi_value v;napi_create_function(env,#f,NAPI_AUTO_LENGTH,f,0,&v);napi_set_named_property(env,exports,#f,v);}
 BIND(canvas) BIND(draw) BIND(decode)
 #ifdef FILM
 BIND(shape) BIND(render) BIND(reset) BIND(texture) BIND(castShadow)
 #endif
 return exports;
}
