// lucario.js (perbaikan: rotasi lebih lambat + drag mouse)
(function(){
  const canvas = document.getElementById('glcanvas');
  const gl = canvas.getContext('webgl');
  if(!gl){ alert('WebGL tidak didukung'); return; }

  // --- SHADER (per-vertex lighting: ambient + diffuse + specular) ---
  const vsSource = `
    attribute vec3 aPosition;
    attribute vec3 aNormal;
    attribute vec4 aColor;
    uniform mat4 uModelView;
    uniform mat4 uProjection;
    varying vec4 vColor;
    varying vec3 vNormal;
    varying vec3 vPosition;
    void main(void){
      vec4 worldPos = uModelView * vec4(aPosition, 1.0);
      gl_Position = uProjection * worldPos;
      vPosition = vec3(worldPos);
      vNormal = mat3(uModelView) * aNormal;
      vColor = aColor;
    }
  `;
  const fsSource = `
    precision mediump float;
    varying vec4 vColor;
    varying vec3 vNormal;
    varying vec3 vPosition;
    uniform vec3 uLightDir;
    void main(void){
      vec3 N = normalize(vNormal);
      vec3 L = normalize(uLightDir);
      float diff = max(dot(N,L),0.0);
      vec3 R = reflect(-L,N);
      vec3 V = normalize(-vPosition);
      float spec = pow(max(dot(R,V),0.0),24.0);
      vec3 ambient = 0.18*vColor.rgb;
      vec3 diffuse = 0.75*diff*vColor.rgb;
      vec3 specular = 0.5*spec*vec3(1.0);
      vec3 color = ambient + diffuse + specular;
      gl_FragColor = vec4(color,vColor.a);
    }
  `;

  function compileShader(src,type){
    const s = gl.createShader(type);
    gl.shaderSource(s,src);
    gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))
      console.error(gl.getShaderInfoLog(s));
    return s;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(vsSource, gl.VERTEX_SHADER));
  gl.attachShader(prog, compileShader(fsSource, gl.FRAGMENT_SHADER));
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog, gl.LINK_STATUS))
    console.error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);

  // --- BUFFERS ---
  let positions=[], normals=[], colors=[], indices=[];
  let idxBase=0;

  function pushFaceQuad(p0,p1,p2,p3,n0,n1,n2,n3,col){
    const verts=[p0,p1,p2,p3];
    const nrms = n0 ? [n0,n1,n2,n3] : null;
    let flat=[0,0,1];
    if(!nrms){
      const ux=p1[0]-p0[0], uy=p1[1]-p0[1], uz=p1[2]-p0[2];
      const vx=p2[0]-p0[0], vy=p2[1]-p0[1], vz=p2[2]-p0[2];
      const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
      const l=Math.hypot(nx,ny,nz);
      flat = l<1e-6 ? [0,0,1] : [nx/l,ny/l,nz/l];
    }
    for(let i=0;i<4;i++){
      positions.push(verts[i][0],verts[i][1],verts[i][2]);
      if(nrms) normals.push(nrms[i][0],nrms[i][1],nrms[i][2]);
      else normals.push(flat[0],flat[1],flat[2]);
      colors.push(col[0],col[1],col[2],col[3]);
    }
    indices.push(idxBase,idxBase+1,idxBase+2, idxBase,idxBase+2,idxBase+3);
    idxBase+=4;
  }

  function pushBox(cx,cy,cz,w,h,d,col){
    const hw=w/2, hh=h/2, hd=d/2;
    const p=[
      [cx-hw,cy-hh,cz+hd],[cx+hw,cy-hh,cz+hd],[cx+hw,cy+hh,cz+hd],[cx-hw,cy+hh,cz+hd],
      [cx-hw,cy-hh,cz-hd],[cx+hw,cy-hh,cz-hd],[cx+hw,cy+hh,cz-hd],[cx-hw,cy+hh,cz-hd]
    ];
    const n=null;
    pushFaceQuad(p[0],p[1],p[2],p[3],n,n,n,n,col);
    pushFaceQuad(p[5],p[4],p[7],p[6],n,n,n,n,col);
    pushFaceQuad(p[4],p[5],p[1],p[0],n,n,n,n,col);
    pushFaceQuad(p[3],p[2],p[6],p[7],n,n,n,n,col);
    pushFaceQuad(p[4],p[0],p[3],p[7],n,n,n,n,col);
    pushFaceQuad(p[1],p[5],p[6],p[2],n,n,n,n,col);
  }

  function pushTri(a,b,c,normal,col){
    positions.push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2]);
    for(let i=0;i<3;i++){ normals.push(normal[0],normal[1],normal[2]); colors.push(col[0],col[1],col[2],col[3]); }
    indices.push(idxBase,idxBase+1,idxBase+2); idxBase+=3;
  }

  function pushTetra(cx,cy,cz,size,dir,col){
    const tip=[cx+dir[0]*size, cy+dir[1]*size, cz+dir[2]*size];
    let ux=0,uy=1,uz=0;
    if(Math.abs(dir[1])>0.9){ ux=1; uy=0; uz=0; }
    const ax=dir[1]*uz-dir[2]*uy;
    const ay=dir[2]*ux-dir[0]*uz;
    const az=dir[0]*uy-dir[1]*ux;
    let al=Math.hypot(ax,ay,az);
    if(al<1e-6){ ux=1; uy=0; uz=0; al=1; }
    const u=[ax/al,ay/al,az/al];
    const vx=dir[1]*u[2]-dir[2]*u[1];
    const vy=dir[2]*u[0]-dir[0]*u[2];
    const vz=dir[0]*u[1]-dir[1]*u[0];
    const b1=[cx+u[0]*size*0.6+vx*size*0.45, cy+u[1]*size*0.6+vy*size*0.45, cz+u[2]*size*0.6+vz*size*0.45];
    const b2=[cx-u[0]*size*0.6+vx*size*0.45, cy-u[1]*size*0.6+vy*size*0.45, cz-u[2]*size*0.6+vz*size*0.45];
    const b3=[cx-vx*size*0.2, cy-vy*size*0.2, cz-vz*size*0.2];
    function nrm(a,b,c){
      const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
      const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
      const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
      const l=Math.hypot(nx,ny,nz);
      return l<1e-6 ? [0,0,1] : [nx/l,ny/l,nz/l];
    }
    pushTri(tip,b1,b2,nrm(tip,b1,b2),col);
    pushTri(tip,b2,b3,nrm(tip,b2,b3),col);
    pushTri(tip,b3,b1,nrm(tip,b3,b1),col);
    pushTri(b1,b2,b3,nrm(b1,b2,b3),col);
  }

  function pushCylinder(cx,cy,cz,radius,height,col,segments=16){
    const hh=height/2;
    const top=[cx,cy+hh,cz], bottom=[cx,cy-hh,cz];
    for(let i=0;i<segments;i++){
      const a1=2*Math.PI*i/segments;
      const a2=2*Math.PI*(i+1)/segments;
      const x1=radius*Math.cos(a1), z1=radius*Math.sin(a1);
      const x2=radius*Math.cos(a2), z2=radius*Math.sin(a2);
      const pT1=[cx+x1,cy+hh,cz+z1], pB1=[cx+x1,cy-hh,cz+z1];
      const pT2=[cx+x2,cy+hh,cz+z2], pB2=[cx+x2,cy-hh,cz+z2];
      const n1=[x1/radius,0,z1/radius], n2=[x2/radius,0,z2/radius];
      pushFaceQuad(pB1,pB2,pT2,pT1,n1,n2,n2,n1,col);
      pushTri(top,pT2,pT1,[0,1,0],col);
      pushTri(bottom,pB1,pB2,[0,-1,0],col);
    }
  }

  // --- WARNA ---
  const blue=[0.02,0.18,0.36,1], yellow=[0.96,0.84,0.18,1], black=[0.04,0.04,0.04,1],
        red=[0.72,0.18,0.18,1], pink=[0.86,0.5,0.63,1], white=[0.98,0.98,0.98,1];

  // --- MODEL LUCARIO ---
  const TORSO_R=0.45;
  pushCylinder(0,-0.05,0,TORSO_R,1.4,blue,16);
  pushBox(0,-0.05,0.46,0.52,0.52,0.06,yellow); // chest
  pushTetra(0,0.08,0.46,0.13,[0,0,1],white); // spike front
  pushTetra(0,0.45,-0.46,0.26,[0,0,-1],white);
  pushTetra(0,-0.2,-0.49,0.18,[0,0,-1],white);

  pushBox(0,0.95,0.08,0.60,0.62,0.5,blue); // head
  pushBox(0,0.78,0.50,0.28,0.2,0.36,[0.08,0.08,0.08,1]); // snout
  pushBox(-0.26,0.86,0.35,0.12,0.08,0.08,black); // eyes
  pushBox(0.26,0.86,0.35,0.12,0.08,0.08,black);
  pushBox(-0.12,0.9,0.35,0.08,0.06,0.02,white);
  pushBox(0.12,0.9,0.35,0.08,0.06,0.02,white);
  pushBox(-0.12,0.9,0.36,0.04,0.03,0.01,black);
  pushBox(0.12,0.9,0.36,0.04,0.03,0.01,black);
  pushBox(0,0.98,0.0,0.38,0.22,0.18,black); // mask
  pushBox(-0.25,1.5,-0.05,0.18,0.6,0.12,blue); // ears
  pushBox(0.25,1.5,-0.05,0.18,0.6,0.12,blue);
  pushBox(-0.25,1.82,-0.05,0.18,0.18,0.12,black);
  pushBox(0.25,1.82,-0.05,0.18,0.18,0.12,black);

  const ARM_R=0.11, ARM_X=TORSO_R+ARM_R+0.005;
  pushCylinder(-ARM_X,0.2,0,ARM_R,0.9,blue,8);
  pushCylinder(ARM_X,0.2,0,ARM_R,0.9,blue,8);
  pushBox(-ARM_X,-0.05,0.05,0.28,0.28,0.28,red);
  pushBox(ARM_X,-0.05,0.05,0.28,0.28,0.28,red);
  pushBox(-ARM_X,-0.2,0.02,0.18,0.08,0.18,black);
  pushBox(ARM_X,-0.2,0.02,0.18,0.08,0.18,black);

  const LEG_R=0.2, LEG_X=0.38;
  pushCylinder(-LEG_X,-1.05,0,LEG_R,0.95,blue,12);
  pushCylinder(LEG_X,-1.05,0,LEG_R,0.95,blue,12);
  pushBox(-LEG_X,-1.55,0.14,0.58,0.28,0.8,pink);
  pushBox(LEG_X,-1.55,0.14,0.58,0.28,0.8,pink);


  // Fungsi cone terbalik (untuk rambut)
function pushHairCone(cx, cy, cz, radiusTip, radiusBase, length, col, segments){
    segments = segments || 12;
    const tip = [cx, cy, cz]; // ujung kecil menempel ke kepala
    const baseZ = cz - length; // pangkal cone menjulur ke belakang

    for(let i=0;i<segments;i++){
        const angle1 = 2*Math.PI*i/segments;
        const angle2 = 2*Math.PI*(i+1)/segments;
        const x1_tip = radiusTip * Math.cos(angle1);
        const y1_tip = radiusTip * Math.sin(angle1);
        const x2_tip = radiusTip * Math.cos(angle2);
        const y2_tip = radiusTip * Math.sin(angle2);

        const x1_base = radiusBase * Math.cos(angle1);
        const y1_base = radiusBase * Math.sin(angle1);
        const x2_base = radiusBase * Math.cos(angle2);
        const y2_base = radiusBase * Math.sin(angle2);

        const pTip1 = [tip[0]+x1_tip, tip[1]+y1_tip, tip[2]];
        const pTip2 = [tip[0]+x2_tip, tip[1]+y2_tip, tip[2]];
        const pBase1 = [cx+x1_base, cy+y1_base, baseZ];
        const pBase2 = [cx+x2_base, cy+y2_base, baseZ];

        // sisi cone
        pushTri(pTip1,pTip2,pBase2,nrm(pTip1,pTip2,pBase2),col);
        pushTri(pTip1,pBase2,pBase1,nrm(pTip1,pBase2,pBase1),col);

        // tutup pangkal
        pushTri([cx,cy,baseZ],pBase2,pBase1,[0,0,-1],col);
    }

    function nrm(a,b,c){
        const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2];
        const vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2];
        const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
        const l=Math.hypot(nx,ny,nz);
        return l<1e-6 ? [0,0,1] : [nx/l,ny/l,nz/l];
    }
}

// Rambut belakang (4 helai)
const hairColor = blue;
pushHairCone(-0.1, 1.05, -0.05, 0.02, 0.08, 0.8, hairColor, 12); // atas kiri
pushHairCone(0.1, 1.05, -0.05, 0.02, 0.08, 0.8, hairColor, 12);  // atas kanan
pushHairCone(-0.12, 0.95, -0.05, 0.03, 0.10, 1.2, hairColor, 12); // bawah kiri
pushHairCone(0.12, 0.95, -0.05, 0.03, 0.10, 1.2, hairColor, 12);  // bawah kanan


  function pushTailConeProper(cx, cy, cz, radiusTip, radiusBase, length, col, segments){
    segments = segments || 16;
    const tip = [cx, cy, cz]; // ujung kecil di pantat
    const baseZ = cz - length; // pangkal besar di belakang

    for(let i=0;i<segments;i++){
        const angle1 = 2*Math.PI*i/segments;
        const angle2 = 2*Math.PI*(i+1)/segments;
        const x1_tip = radiusTip * Math.cos(angle1);
        const y1_tip = radiusTip * Math.sin(angle1);
        const x2_tip = radiusTip * Math.cos(angle2);
        const y2_tip = radiusTip * Math.sin(angle2);

        const x1_base = radiusBase * Math.cos(angle1);
        const y1_base = radiusBase * Math.sin(angle1);
        const x2_base = radiusBase * Math.cos(angle2);
        const y2_base = radiusBase * Math.sin(angle2);

        const pTip1 = [tip[0]+x1_tip, tip[1]+y1_tip, tip[2]];
        const pTip2 = [tip[0]+x2_tip, tip[1]+y2_tip, tip[2]];
        const pBase1 = [cx+x1_base, cy+y1_base, baseZ];
        const pBase2 = [cx+x2_base, cy+y2_base, baseZ];

        // sisi cone
        pushTri(pTip1,pTip2,pBase2,nrm(pTip1,pTip2,pBase2),col);
        pushTri(pTip1,pBase2,pBase1,nrm(pTip1,pBase2,pBase1),col);

        // tutup pangkal besar
        pushTri([cx,cy,baseZ],pBase2,pBase1,[0,0,-1],col);
    }

    function nrm(a,b,c){
        const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2];
        const vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2];
        const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
        const l=Math.hypot(nx,ny,nz);
        return l<1e-6 ? [0,0,1] : [nx/l,ny/l,nz/l];
    }
}

// Panggil
pushTailConeProper(0, -0.70, -0.45, 0.08, 0.3, 1.6, blue, 16);


  function pushCylinderRot(cx, cy, cz, radius, height, col, segments, dir) {
    // dir = [dx, dy, dz] arah silinder
    segments = segments || 16;
    const len = Math.hypot(dir[0], dir[1], dir[2]);
    const ux = dir[0]/len, uy = dir[1]/len, uz = dir[2]/len;
    
    // pangkal
    const bx = cx, by = cy, bz = cz;
    // ujung
    const tx = cx + dir[0], ty = cy + dir[1], tz = cz + dir[2];
    
    for(let i=0;i<segments;i++){
        const angle1 = 2*Math.PI*i/segments;
        const angle2 = 2*Math.PI*(i+1)/segments;
        const x1 = radius*Math.cos(angle1), z1 = radius*Math.sin(angle1);
        const x2 = radius*Math.cos(angle2), z2 = radius*Math.sin(angle2);

        // Posisi pangkal & ujung dengan offset arah condong
        const pBot1 = [bx+x1, by, bz+z1];
        const pBot2 = [bx+x2, by, bz+z2];
        const pTop1 = [tx+x1, ty, tz+z1];
        const pTop2 = [tx+x2, ty, tz+z2];

        const nRad1 = [x1/radius, 0, z1/radius];
        const nRad2 = [x2/radius, 0, z2/radius];

        pushFaceQuad(pBot1,pBot2,pTop2,pTop1, nRad1,nRad2,nRad2,nRad1, col);
        pushTri([tx,ty,tz],pTop2,pTop1,[0,1,0],col);
        pushTri([bx,by,bz],pBot1,pBot2,[0,-1,0],col);
    }
}


  // --- BUFFERS GL ---
  const bufPos=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,bufPos); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(positions),gl.STATIC_DRAW);
  const bufNrm=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,bufNrm); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(normals),gl.STATIC_DRAW);
  const bufCol=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,bufCol); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(colors),gl.STATIC_DRAW);
  const bufIdx=gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,bufIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);

  const aPos=gl.getAttribLocation(prog,'aPosition');
  const aNrm=gl.getAttribLocation(prog,'aNormal');
  const aCol=gl.getAttribLocation(prog,'aColor');
  const uMV=gl.getUniformLocation(prog,'uModelView');
  const uProj=gl.getUniformLocation(prog,'uProjection');
  const uLight=gl.getUniformLocation(prog,'uLightDir');

  gl.bindBuffer(gl.ARRAY_BUFFER,bufPos); gl.vertexAttribPointer(aPos,3,gl.FLOAT,false,0,0); gl.enableVertexAttribArray(aPos);
  gl.bindBuffer(gl.ARRAY_BUFFER,bufNrm); gl.vertexAttribPointer(aNrm,3,gl.FLOAT,false,0,0); gl.enableVertexAttribArray(aNrm);
  gl.bindBuffer(gl.ARRAY_BUFFER,bufCol); gl.vertexAttribPointer(aCol,4,gl.FLOAT,false,0,0); gl.enableVertexAttribArray(aCol);

  // --- ROTASI & DRAG ---
  let angleX=0, angleY=0, autoSpeed=0.002;
  let dragging=false, lastX=0,lastY=0;

  canvas.addEventListener('mousedown', e=>{ dragging=true; lastX=e.clientX; lastY=e.clientY; });
  canvas.addEventListener('mouseup', e=>{ dragging=false; });
  canvas.addEventListener('mouseout', e=>{ dragging=false; });
  canvas.addEventListener('mousemove', e=>{
    if(dragging){
      const dx=e.clientX-lastX, dy=e.clientY-lastY;
      angleX += dx*0.01; angleY += dy*0.01;
      lastX=e.clientX; lastY=e.clientY;
    }
  });
  

  function draw(){
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clearColor(0.9,0.9,0.9,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);

    const aspect=canvas.width/canvas.height;
    const fovy=Math.PI/3, near=0.1, far=50;
    const f = 1/Math.tan(fovy/2);
    const proj = [
      f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1,
      0,0,(2*far*near)/(near-far),0
    ];
    gl.uniformMatrix4fv(uProj,false,new Float32Array(proj));

    const cx=Math.cos(angleX), sx=Math.sin(angleX), cy=Math.cos(angleY), sy=Math.sin(angleY);
    const mv=[
      cx, sy*sx, -cy*sx,0,
      0, cy, sy,0,
      sx, -sy*cx, cy*cx,0,
      0,0,-6,1
    ];
    
    gl.uniformMatrix4fv(uMV,false,new Float32Array(mv));
    gl.uniform3fv(uLight,[0.5,0.7,1]);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,bufIdx);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);

    angleX += autoSpeed;
    requestAnimationFrame(draw);
  }

  draw();
})();
