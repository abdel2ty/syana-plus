'use client';
import { useEffect, useRef } from 'react';
// 3D model of the shop's precision screwdriver, built in code.
export default function Screwdriver3D() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { let stop = false, clean = () => {};
    import('three').then(T => { if (stop || !box.current) return;
      let r: any; try { r = new T.WebGLRenderer({antialias:true,alpha:true}); } catch { box.current.innerHTML = '<img src="/driver.png" alt="" height="80">'; return; }
      r.setPixelRatio(Math.min(devicePixelRatio,2)); r.setSize(66,90); box.current.append(r.domElement);
      const scene = new T.Scene(), cam = new T.PerspectiveCamera(30,220/300,.1,100), tool = new T.Group(), tilt = new T.Group(); cam.position.z = 15;
      const steel = new T.MeshStandardMaterial({color:0xaab4c0,metalness:.75,roughness:.3,flatShading:true});
      const dark = new T.MeshStandardMaterial({color:0x4b5563,metalness:.8,roughness:.35,flatShading:true});
      const part = (top:number,bottom:number,h:number,y:number,m=steel,seg=32) => { const c = new T.Mesh(new T.CylinderGeometry(top,bottom,h,seg),m); c.position.y = y; tool.add(c); };
      part(.78,.78,.5,-3.7,steel,48); part(.28,.28,2.1,-2.4); part(.5,.5,.45,-1.15,dark);
      for (let i=0;i<4;i++) { part(.58,.58,.52,-.6+i*.62,steel,10); part(.44,.44,.1,-.29+i*.62,dark); }
      part(.32,.4,1.4,2.45); part(.14,.14,.35,3.3,dark); part(.07,.07,1,3.95); part(.035,.06,.6,4.75,dark,6);
      const dot = new T.Mesh(new T.SphereGeometry(.12),new T.MeshStandardMaterial({color:0x2fa5e1})); dot.position.set(0,-1.15,.5); tool.add(dot);
      tilt.add(tool); tilt.rotation.z = -.5; tilt.scale.setScalar(.85);
      const sun = new T.DirectionalLight(0xffffff,3); sun.position.set(4,3,6); const rim = new T.DirectionalLight(0x55b7e8,3); rim.position.set(-5,0,2);
      scene.add(tilt, sun, rim, new T.AmbientLight(0xffffff,1.2));
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      r.setAnimationLoop((ms:number) => { if (!still) tool.rotation.y = ms/220; r.render(scene,cam); });
      clean = () => { r.setAnimationLoop(null); scene.traverse((o:any)=>o.geometry?.dispose()); r.dispose(); r.forceContextLoss(); r.domElement.remove(); };
    });
    return () => { stop = true; clean(); };
  }, []);
  return <div ref={box} aria-hidden="true"/>;
}
