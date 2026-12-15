import * as T from 'three'
import {touch} from './data'

export function makeStage(){
  const renderer=new T.WebGLRenderer({antialias:!touch, powerPreference:'high-performance'})
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.12
  document.body.prepend(renderer.domElement)
  const camera=new T.PerspectiveCamera(55,1,.08,110)
  const scene=new T.Scene()
  const sky=new T.Color(0xffe7bd),fog=new T.FogExp2(0xe2d4a3,.048)
  scene.background=sky; scene.fog=fog
  const sun=new T.DirectionalLight(0xffdf9e,3.45)
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(touch?1024:2048)
  sun.shadow.bias=-.00016
  sun.shadow.normalBias=.019
  Object.assign(sun.shadow.camera,{left:-15,right:15,bottom:-15,top:15,near:1,far:69})
  sun.shadow.camera.updateProjectionMatrix()
  const skylight=new T.HemisphereLight(0xe7f2ff,0xffd5a7,1.4)
  const fill=new T.DirectionalLight(0xd7edff,1.07)
  fill.position.set(-4,6,6)
  const portrait=new T.DirectionalLight(0xffe1b0,2.12)
  portrait.position.set(-3,3.46,3.8)
  const rim=new T.DirectionalLight(0xffecbd,2.8)
  rim.position.set(3,2,-3)
  portrait.layers.set(1);rim.layers.set(1)
  camera.layers.enable(1)
  scene.add(sun,sun.target,fill,skylight,portrait,rim)
  // Depth-dependent bokeh for the camp portrait. Gameplay always uses a sharp image.
  // Render directly on mobile to avoid an extra multisampled HDR framebuffer.
  const bokeh=!touch&&renderer.extensions.has('EXT_color_buffer_float')
  const pass=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType, samples:2,depthTexture:new T.DepthTexture(1,1)})
  const flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const uniforms={colorMap:{value:pass.texture},depthMap:{value:pass.depthTexture},
    aspect:{value:1},focus:{value:4.5},time:{value:0}}
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
    varying vec2 v;
    uniform sampler2D colorMap,depthMap;
    uniform float aspect,focus,time;
    float depth(vec2 p){return 8.8/(110.-texture2D(depthMap,p).x*109.92);}
    void main(){
      float d=depth(v), radius=.008*smoothstep(.56,5.8,abs(d-focus));
      vec3 base=texture2D(colorMap,v).rgb;
      vec3 color=base;
      vec2 vec=vec2(0,1);
      float acc=1.;
      if(radius>.0002){
        for(int i=1;i<=22;i++){
          vec=mat2(-.73737,-.67549,.67549,-.73737)*vec;
          vec2 p=v+vec*sqrt(float(i)/22.)*radius/vec2(aspect,1.);
          vec3 s=texture2D(colorMap,p).rgb;
          float w=(1.+min(3.,dot(s,vec3(.27,.59,.14))))*smoothstep(.19,.68,abs(depth(p)-focus));
          color+=s*w;acc+=w;
        }
        color/=acc;
      }
      // Amber light filtered through the canopy.
      vec2 q=(v-vec2(.904,1.09))*vec2(aspect,1.);
      float a=atan(q.x,-q.y);
      float rays=.36+.21*sin(27.*a+.11*time)+.13*sin(64.*a)+.15*sin(41.*a+.08*time)+.08*sin(118.*a);
      float light=pow(max(0.,1.-length(q)*.8),2.);
      color+=vec3(1.0,.69,.28)*light*(.32+rays)*smoothstep(3.8,12.,d);
      color*=1.-.32*dot(v-.5,v-.5);
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}))
  let mode='',resolution=1.45
  function size(){
    const w=innerWidth,h=innerHeight
    const scale=Math.min(devicePixelRatio,resolution,2200/w)
    renderer.setPixelRatio(scale)
    renderer.setSize(w,h)
    camera.aspect=uniforms.aspect.value=w/h
    if(mode==='title'){
      const narrow=w/h<1.05
      // Keep the wanderer and companion clear of the touch menu and toolbar.
      const offsetX=narrow?(touch?.067:-.052):-.183
      camera.setViewOffset(w,h,w*offsetX,narrow?h*(touch?.265:.231):0,w,h)
      if(bokeh)pass.setSize(Math.round(w*scale),Math.round(h*scale))
    }else camera.clearViewOffset()
    camera.updateProjectionMatrix()
  }
  window.addEventListener('resize',size)
  function quality(high:boolean){
    resolution=high?1.45:touch?1:.78
    renderer.shadowMap.enabled=high
    size()
  }
  function render(t:number,p:T.Vector3,state:string,yaw=0,zoom=1){
    const title=state==='title',market=state==='market'
    if(mode!==state){
      mode=state
      size()
      fog.density=title?.031:market?.019:.023
      fog.color.setHex(market?0xf2dfc6:title?0xf5d698:0xb2c7b2)
      if(market)sky.setHex(0xa7d3ed)
      else sky.copy(fog.color)
      sun.intensity=market?2.56:3.25
      fill.intensity=market?1.1:.57
      skylight.intensity=market?1.36:.92
      portrait.visible=rim.visible=title
      if(!title)pass.setSize(1,1)
    }
    if(title){
      const portraitMode=innerWidth/innerHeight<1.05
      const distance=portraitMode?Math.max(touch?7.4:5.8,2.85/camera.aspect):Math.max(4.51,5.74/camera.aspect)
      uniforms.focus.value=distance
      camera.fov=portraitMode?44:37
      camera.position.set(.18+.16*Math.sin(t*.21),1.25+.04*Math.cos(t*.366),distance)
      camera.lookAt(0,.99,0)
    }else{
      const h=market?4.25:8.95,d=market?7.24:8.4
      // On a narrow screen, keep approaching enemies and nearby stalls in view.
      const narrow=touch?T.MathUtils.clamp((1-camera.aspect)*2,0,1):0
      camera.fov=market?57+13*narrow:56+18*narrow
      camera.position.set(p.x+Math.sin(yaw)*d*zoom,p.y+h*zoom,p.z+Math.cos(yaw)*d*zoom)
      camera.lookAt(p.x,p.y+(market?1.92:.48),p.z)
    }
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    sun.target.position.copy(p)
    sun.position.copy(p).add(market?new T.Vector3(-12,22,13):new T.Vector3(14,19,-11))
    uniforms.time.value=t
  }
  function draw(){
    if(mode==='title'&&bokeh){
      renderer.setRenderTarget(pass)
      renderer.render(scene,camera)
      renderer.setRenderTarget(null)
      renderer.render(quad,flat)
    }else renderer.render(scene,camera)
  }
  return {scene,renderer,camera,render,draw,quality}
}
