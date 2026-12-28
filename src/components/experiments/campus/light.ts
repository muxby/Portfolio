import * as T from "three";
import { paint, sheet } from "./kit";

// Only the atmosphere is time-dependent at rest. Retain the fully lit colour
// and depth of the city until a camera change instead of redrawing every tree.
export function lighting(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera) {
  const target=new T.WebGLRenderTarget(1,1,{
    samples: Math.min(renderer.capabilities.maxSamples,4),
    depthTexture:new T.DepthTexture(1,1),
    colorSpace:T.SRGBColorSpace,
  });
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  const sun=new T.DirectionalLight(0xffebcb,3.28);
  sun.position.set(-164,150,-49);
  sun.castShadow=true;
  const resolution=Math.min(renderer.capabilities.maxTextureSize,4096);
  sun.shadow.mapSize.set(resolution,resolution);
  Object.assign(sun.shadow.camera,{left:-195,right:195,top:195,bottom:-195,near:1,far:515});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.092;
  sun.shadow.bias=-.00012;
  sun.shadow.radius=1.46;
  scene.background=new T.Color(0xbdcedd);
  scene.fog=new T.FogExp2(0xd1d9ea,.00048);
  scene.add(sun,new T.HemisphereLight(0xd0ddff,0xffead6,1.45));

  const letters=sheet(1536,156);
  letters.textAlign="center";letters.textBaseline="middle";
  letters.font="700 128px monospace";
  letters.fillStyle="#062d20";
  const name="FAST ISLAMABAD";
  for(let i=0;i<name.length;i++) letters.fillText(name[i]!,95+i*103,83);
  const banner=new T.Mesh(
    new T.CylinderGeometry(16.6,16.6,4.62,64,1,true,-1.11,2.22),
    new T.MeshBasicMaterial({map:paint(letters),transparent:true,alphaTest:.12}),
  );
  banner.position.y=4.45;
  const typeLayer=new T.Scene();
  typeLayer.add(banner);
  banner.material.opacity=.88;
  const screen=new T.Scene();
  const eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const uniforms={
    plate:{value:target.texture},zMap:{value:target.depthTexture},
    invVP:{value:new T.Matrix4()},viewer:{value:camera.position},
    pixel:{value:new T.Vector2()},tick:{value:0},intro:{value:0},
    highlight:{value:new T.Vector2()},focus:{value:0},
  };
  const post=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 tex;
      void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      uniform sampler2D plate,zMap;
      uniform mat4 invVP;
      uniform vec3 viewer;
      uniform vec2 pixel,highlight;
      uniform float tick,intro,focus;
      varying vec2 tex;
      float hash(vec2 v){
        vec3 q=fract(v.xyx*vec3(.1031,.103,.0973)); q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
        return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);
      }
      vec3 point(vec2 uv){
        vec4 q=invVP*vec4(vec3(uv,texture2D(zMap,uv).x)*2.-1.,1.);
        return q.xyz/q.w;
      }
      float shine(float d,float w){return w/(w+d*d);}
      void main(){
        vec3 col=texture2D(plate,tex).rgb;
        vec3 w=point(tex);
        vec3 ray=normalize(viewer-w);
        float seed=hash(gl_FragCoord.xy);
        float ao=0.;
        vec3 glow=vec3(0.);
        // Depth-aware contact shading at the base of façades, with a small
        // lens scatter from the brightest sunlit edges.
        float phase=seed*6.28318;
        for(int i=0;i<8;i++){
          phase+=2.39996;
          vec2 pos=tex+pixel*vec2(sin(phase),cos(phase))*(1.3+float(i)*1.48);
          vec3 delta=point(pos)-w;
          ao+=smoothstep(.08,.85,delta.y)*max(0.,1.-length(delta)*.24);
          glow+=max(texture2D(plate,pos).rgb-.61,0.);
        }
        col*=1.-ao*.066;
        col+=glow*.035;
        float air=smoothstep(265.,445.,length(viewer-w));
        col=mix(col,vec3(.47,.55,.66),air*.093);
        vec2 p=w.xz;
        float d=length(p);
        float t=tick;
        float coast=p.x-121.-p.y*.81-5.*sin(p.y*.069)-3.*sin(p.y*.13);
        if(coast>-4.&&abs(w.y-.052)<.024){
          float wave=noise(p*vec2(2.,9.)+vec2(t*.45,t*.33));
          col+=.19*pow(wave,7.);
          col+=vec3(.4)*shine(mod(coast+t,5.)-2.5,.35)*exp(-max(0.,coast)*.32)*wave;
        }
        vec2 v=normalize(ray.xz);
        float side=abs(dot(p,vec2(-v.y,v.x)));
        float along=-dot(v,p);
        float up=w.y+along*ray.y/max(.01,length(ray.xz));
        float beam=(1.-.88*focus)*exp(-side*side*.007)*smoothstep(-10.,8.,along+4.)*(1.-smoothstep(0.,68.,up));
        float column=1.-smoothstep(16.4,16.9,side);
        float depth=sqrt(max(0.,16.6*16.6-side*side));
        float entry=up-depth*ray.y/max(.01,length(ray.xz));
        float veil=column*step(-depth,along)*smoothstep(-.4,.3,entry)*(1.-smoothstep(4.,10.,entry));
        float pulse=sin(t*1.8)*.09+.91;
        float edge=shine(d-16.7,.039)+.27*shine(d-17.35,.017);
        float scan=mod(t*3.5,15.);
        float ripple=shine(d-16.-scan,.047)*(1.-scan/15.);
        float light=(1.-focus*.45)*(1.-smoothstep(10.,21.,d))*pulse;
        float shafts=(.69+.28*sin(t*.48+side*2.3)+.19*sin(side*7.7-t))*beam;
        col+=vec3(.09,.9,.13)*light*(.19+.85*col);
        col+=vec3(.31,1.,.32)*(edge*1.55+ripple*.45+.17*veil+shafts*.21+beam*.25);
        col+=vec3(.68,1.,.56)*beam*light*.14;
        col+=vec3(.06,.52,.035)*shine(d-16.7,8.);
        float halo=shine(d-27.3,2.)*.095+.032*(1.-smoothstep(17.,28.,d));
        col+=vec3(.19,1.,.24)*halo*pulse;
        col+=vec3(.35,1.,.35)*shine(d-27.4,.006)*.19;
        col+=vec3(1.,.94,.65)*focus*shine(length(p-highlight)-13.3,.05)*pulse;
        vec2 uv=tex-.5;
        float fade=dot(uv,uv);
        col*=1.-.56*smoothstep(.15,.61,fade);
        col*=1.-.29*smoothstep(.83,1.,tex.y);
        col=col/(1.+max(vec3(0.),col-.72)*.59);
        col+=.013*(seed-.5);
        if(intro<1.){
          vec2 q=uv*4.+vec2(sign(uv.x)*-intro*1.6,t*.09);
          float f=noise(q)+.52*noise(q*2.2)+.25*noise(q*5.)+.12*noise(q*12.);
          float cloud=smoothstep(.0,.76,f*.54+length(uv)*1.14+.52-intro*2.31);
          col=mix(col,vec3(.71,.78,.84)*(.48+.43*f),cloud);
        }
        gl_FragColor=vec4(max(vec3(0.),col),1.);
        #include <colorspace_fragment>
      }
    `,
  });
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),post);
  screen.add(quad);
  return {
    resize(w:number,h:number) {
      target.setSize(w,h);
      uniforms.pixel.value.set(1/w,1/h);
    },
    draw(dirty:boolean,heading:number,time:number,intro:number,x:number,z:number) {
      if(dirty){
        banner.rotation.y=heading;
        renderer.setRenderTarget(target);
        renderer.render(scene,camera);
        uniforms.invVP.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
        renderer.setRenderTarget(null);
      }
      uniforms.tick.value=time;
      banner.material.opacity=((x||z) ? .32 : .84)*Math.max(0,Math.min(1,(intro-.66)*3));
      uniforms.intro.value=intro;
      uniforms.highlight.value.set(x,z);
      uniforms.focus.value=x||z?1:0;
      renderer.render(screen,eye);
      renderer.autoClear=false;
      renderer.clearDepth();
      renderer.render(typeLayer,camera);
      renderer.autoClear=true;
    },
    dispose(){
      banner.geometry.dispose();banner.material.map?.dispose();banner.material.dispose();
      target.dispose();
      sun.shadow.dispose();
      post.dispose();quad.geometry.dispose();
    },
  };
}
