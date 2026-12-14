// Orthographic teaching views. IDs follow the model, never the painter's order.
(function (root) {
  'use strict';
  const R = root.GeometryRenderer;
  const EPS = 1e-7;
  const cross = (u, v) => u[0]*v[1] - u[1]*v[0];
  const delta = (a, b) => b.map((x, i) => x - a[i]);
  const at = (a, b, t) => a.map((x, i) => x + t*(b[i] - x));
  const xy = p => p[0].toFixed(3) + ',' + p[1].toFixed(3);
  const path = (a, b) => 'M' + xy(a) + 'L' + xy(b);
  const points = ring => ring.map(xy).join(' ');
  const edges = ring => ring.map((a, i) => [a, ring[(i+1) % ring.length]]);

  function frame(models, camera, width, height, guides=[]) {
    const cam = {zoom:1, panX:0, panY:0, ...camera};
    function bounds(g) {
      const rotated = g.faces.flat().concat(guides).map(p => R.rotate(p, cam));
      return [0, 1].map(i => {
        const values = rotated.map(p => p[i]);
        const min = Math.min(...values), max = Math.max(...values);
        return {size:max-min, mid:(max+min)/2};
      });
    }
    const boxes = new Map(models.map(g => [g, bounds(g)]));
    const scale = Math.min(...Array.from(boxes.values(), ([x,y]) =>
      .84 * Math.min(width / Math.max(x.size, EPS), height / Math.max(y.size, EPS))));
    function view(g) {
      const [x,y] = boxes.get(g) || bounds(g);
      const cx = width/2 - x.mid*scale*cam.zoom + cam.panX;
      const cy = height/2 + y.mid*scale*cam.zoom + cam.panY;
      const project = p => R.project(p, cam, cx, cy, scale);
      const rightAngle = (foot, head, alongBase, color='#a7520e') =>
        R.rightAngle(foot, head, alongBase, cam, cx, cy, scale, 16/(scale*cam.zoom), color);
      const draw = (options = {}) => render(options.model || g, options, project, cam, width, height);
      const hiddenAt = point => {
        const p=project(point);
        return occluded(p,g.faces.filter(face=>R.facesViewer(face,cam)).map(face=>{
          const ring=face.map(project);
          return {segments:edges(ring),depth:plane(ring)};
        }));
      };
      return {project, rightAngle, draw, hiddenAt};
    }
    return {scale, view};
  }

  // Smaller camera depth is nearer. Depth is affine on each projected planar
  // face, including concave caps. Use the widest triangle to avoid unstable
  // calculations at nearly edge-on viewpoints.
  function plane(ring) {
    const a = ring[0];
    let dx = 0, dy = 0, area = 0;
    for (let i = 1; i+1 < ring.length; i++) {
      const u = delta(a, ring[i]), v = delta(a, ring[i+1]);
      const det = cross(u, v);
      if (Math.abs(det) <= Math.max(EPS, area)) continue;
      area = Math.abs(det);
      dx = (u[2]*v[1] - u[1]*v[2]) / det;
      dy = (u[0]*v[2] - u[2]*v[0]) / det;
    }
    return area ? p => a[2] + (p[0]-a[0])*dx + (p[1]-a[1])*dy : null;
  }
  function contains(face, [x,y], boundary = false) {
    let inside = false;
    for (const [[ax,ay],[bx,by]] of face.segments) {
      const s = (bx-ax)*(y-ay) - (by-ay)*(x-ax);
      if (Math.abs(s) < EPS && (x-ax)*(x-bx) <= EPS && (y-ay)*(y-by) <= EPS) return boundary;
      if ((ay > y) !== (by > y) && (s > 0) === (by > ay)) inside = !inside;
    }
    return inside;
  }

  // Every change of visibility on a model edge is at a projected boundary.
  // In particular one long edge can disappear and return behind a U-shaped lip.
  function intervals(a, b, segments) {
    const cuts = [0,1], u = delta(a,b);
    for (const [c,d] of segments) {
      const v = delta(c,d), offset = delta(a,c), det = cross(u,v);
      if (Math.abs(det) < EPS) continue;
      const t = cross(offset,v)/det, r = cross(offset,u)/det;
      if (t > EPS && t < 1-EPS && r > -EPS && r < 1+EPS) cuts.push(t);
    }
    cuts.sort((a,b) => a-b);
    const pieces = [];
    for (let i = 1; i < cuts.length; i++) {
      const l = cuts[i-1], r = cuts[i];
      if (r-l > EPS) pieces.push({start:at(a,b,l), end:at(a,b,r), mid:at(a,b,(l+r)/2)});
    }
    return pieces;
  }
  const occluded = (p, faces) => faces.some(f =>
    f.depth && f.depth(p) < p[2] - EPS && contains(f, p, true));

  // Mean depth alone can put a long recess wall over a nearer short wall.
  // Resolve the actual overlap order before emitting the SVG polygons.
  function painter(faces, segments) {
    for (const f of faces) {
      if (!f.depth) continue;
      for (const [a,b] of f.segments) {
        for (const {mid} of intervals(a,b,segments)) {
          for (const other of faces) {
            if (other === f || !other.depth || !contains(other,mid)) continue;
            const z = other.depth(mid) - mid[2];
            if (z > EPS) f.behind.add(other);
            if (z < -EPS) other.behind.add(f);
          }
        }
      }
    }
    const order = [], seen = new Set();
    function visit(f) {
      if (seen.has(f)) return;
      seen.add(f);
      f.behind.forEach(visit);
      order.push(f);
    }
    faces.sort((a,b) => b.z-a.z).forEach(visit);
    return order;
  }

  function faceLabels(faces, labels, width, height, used=[]) {
    return faces.slice().reverse().map((face, i) => {
      if (!labels[face.id] || !face.depth) return '';
      const nearer = faces.slice(faces.length-i);
      const ys = face.ring.map(p => p[1]);
      const min = Math.max(0, Math.min(...ys)), max = Math.min(height, Math.max(...ys));
      const text = String(labels[face.id]).replaceAll('&','&amp;').replaceAll('<','&lt;');
      const half = Math.max(12, text.length*5 + 3);
      const free = (x,y) => x > half && x < width-half && y > 12 && y < height-12 &&
        used.every(p => Math.abs(p[0]-x) > half+p[2]+3 || Math.abs(p[1]-y) > 23);
      const belongs = p => contains(face,p) && !nearer.some(f => contains(f,p,true));
      // A vertex mean can fall in the opening of a notched face. Search for a
      // readable patch in the visible polygon, then anchor a leader if narrow.
      let best = -Infinity, anchor;
      for (let k=0; k<11; k++) {
        const y = min + (max-min)*(k+.5)/11;
        const pieces = intervals([0,y], [width,y], [face,...nearer].flatMap(f => f.segments));
        for (const {start,end,mid} of pieces) {
          if (!belongs(mid)) continue;
          const [x] = mid, room = end[0]-start[0];
          const fits = free(x,y) && room >= half*2 &&
            [[-half,-10],[half,-10],[-half,10],[half,10]].every(([u,v]) => belongs([x+u,y+v]));
          const score = (fits ? 1e4 : 0) + Math.min(70,room) - Math.abs(k-5)*1.8;
          if (score > best) { best = score; anchor = mid; }
        }
      }
      if (!anchor) return '';
      let [x,y] = anchor, leader = '';
      if (best < 1e4) {
        let candidate;
        for (let r=26; r<Math.max(width,height) && !candidate; r+=14) {
          for (let a=0; a<16; a++) {
            const p = [x + r*Math.cos(a*Math.PI/8), y + r*Math.sin(a*Math.PI/8)];
            const clear = [[0,0],[-half,0],[half,0],[0,-10],[0,10]].every(([u,v]) =>
              !faces.some(f => contains(f,[p[0]+u,p[1]+v],true)));
            if (free(...p) && clear) { candidate = p; break; }
          }
        }
        if (!candidate) { if (!free(x,y)) return ''; }
        else {
          [x,y] = candidate;
          leader = '<path d="'+path(anchor,candidate)+'" stroke="#244259" stroke-width="1.4"/>'+
            '<circle cx="'+anchor[0]+'" cy="'+anchor[1]+'" r="2.6" fill="#244259"/>';
        }
      }
      used.push([x,y,half]);
      // A narrow edge-on face can be hard to hit. Its external label is a
      // second target for the very same ID, including on touch screens.
      return '<g cursor="pointer" data-face-label="'+face.id+'">'+leader+
        (leader ? '<rect x="'+(x-22)+'" y="'+(y-22)+'" width="44" height="44" fill="transparent" pointer-events="all"/>' : '')+
        '<text pointer-events="none" text-anchor="middle" x="'+x+'" y="'+(y+6)+'" fill="#173a54" font-size="17" font-weight="650" stroke="white" stroke-width="4" paint-order="stroke">'+text+'</text></g>';
    }).join('');
  }

  // A stroke alone has a zero-width geometric box when exactly vertical.
  // Make the hit area follow each exposed piece and leave room at corners.
  function edgeHit(a,b) {
    const [dx,dy] = delta(a,b), length = Math.hypot(dx,dy);
    if (length < EPS) return '';
    const half = Math.min(22,Math.max(6,length*.25));
    const side = (p,k) => [p[0]-dy*k/length,p[1]+dx*k/length];
    return path(side(a,half),side(b,half))+'L'+xy(side(b,-half))+'L'+xy(side(a,-half))+'Z';
  }

  function structure(g, project, faces, segments, feature, marked, hidden, badEdges, stage) {
    const lower = g.rows[0].map(project), upper = g.rows.at(-1).map(project);
    const n = g.n, drawn = [], dotted = [];
    const add = (front, id, content) => {
      const data = id == null ? 'pointer-events="none"' : 'data-structure="'+id+'" cursor="pointer"';
      (front ? drawn : dotted).push('<g '+data+'>'+content+'</g>');
    };
    const joining = lower.map((a,i) => [a,upper[i]]);
    if (feature === 'edge' || hidden || badEdges.length || stage === 2) {
      [...edges(lower), ...edges(upper), ...joining].forEach(([a,b], id) => {
        const bad = badEdges.includes(id), connector = stage === 2 && id >= n*2;
        if (!bad && !connector && feature !== 'edge' && !hidden) return;
        const active = feature === 'edge' && marked.has(id);
        let front = '', back = '', targetPath = '';
        for (const {start,end,mid} of intervals(a,b,segments)) {
          const behind = occluded(mid,faces);
          if (behind) back += path(start,end);
          else front += path(start,end);
          if (feature==='edge' && (!behind || hidden)) targetPath += edgeHit(start,end);
        }
        if (!front && !hidden && !connector && !bad) return;
        const visible = bad || connector || feature === 'edge' ? front : '';
        const concealed = hidden || bad || connector ? back : '';
        const target = targetPath ? '<path d="'+targetPath+'" fill="transparent"/>' : '';
        const color = bad ? '#a82d48' : active ? '#a55300' : '#274f6c';
        const width = active || bad ? 5 : 2.7;
        const ink = (visible ? '<path d="'+visible+'" stroke="'+color+'" stroke-width="'+width+'"/>' : '')+
          (concealed ? '<path d="'+concealed+'" stroke="'+(active || bad ? color : '#68788c')+'" stroke-width="'+width+'" stroke-dasharray="6 5"/>' : '');
        if (ink) add(front, feature === 'edge' ? id : null, target+ink);
      });
    }
    if (feature === 'vertex') {
      [...lower,...upper].forEach((p,id) => {
        const front = !occluded(p,faces);
        if (!hidden && !front) return;
        const active = marked.has(id), color = active ? '#a55300' : front ? '#163e59' : '#65748a';
        add(front, id, '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="22" fill="transparent"/>'+
          '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(active?8:6)+'" fill="'+(front?color:'white')+'" stroke="'+color+'" stroke-width="'+(active?4:2)+'"'+
          (front?'':' stroke-dasharray="5 3"')+'/>');
      });
    }
    return dotted.join('') + drawn.join('');
  }

  // Lighting follows orientation, so the colour of a face cannot give away
  // the index of the original base in the unmarked identification activity.
  function shade(face, cam) {
    const [a,b] = face;
    const [x,y,z] = delta(a,b), [u,v,w] = delta(a,face.at(-1));
    const normal = [y*w-z*v,z*u-x*w,x*v-y*u];
    const [left,up,depth] = R.rotate(normal,cam);
    // At a reflex first corner the local cross product points inward.
    const light = (depth>0 ? -1 : 1)*(up-.72*left) / Math.max(Math.hypot(...normal), EPS);
    const level = Math.max(0, Math.min(4, Math.round(2+light*2)));
    return ['#8eb9df','#a3caea','#b9d8f0','#c5e0f5','#d7ebf9'][level];
  }

  function render(g, options, project, cam, width, height) {
    const {stage=3, roles=false, labels, selected=[], feature, marked=[], hidden=false,
      highlight=null, badEdges=[], wire=false} = options;
    const picked = new Set(selected), counted = new Set(marked);
    if (feature === 'face') counted.forEach(id => picked.add(id));
    const faces = [];
    const limit = stage === 0 ? 1 : stage < 3 ? 2 : g.faces.length;
    for (let id=0; id<limit; id++) {
      const face = g.faces[id];
      if (options.omit?.includes(id)) continue;
      if (stage === 3 && !R.facesViewer(face,cam) &&
          !(options.paper && R.facesViewer(face.slice().reverse(),cam))) continue;
      const ring = face.map(project);
      faces.push({id, ring, segments:edges(ring), depth:plane(ring), z:R.depth(face,cam), behind:new Set()});
    }
    const segments = faces.flatMap(f => f.segments);
    const ordered = painter(faces,segments);
    const outline = id => picked.has(id) ? '#a55300' : highlight === id ? '#185baf' : roles && id < 2 ? '#086961' : '#244259';
    const art = ordered.map(({ring,id}) => {
      const active = picked.has(id), focus = highlight === id;
      const color = active ? '#ffcf75' : focus ? '#77b6fa' : roles && id < 2 ? '#92d6ca' :
        shade(g.faces[id], cam);
      const data = feature === 'face' ? ' data-structure="'+id+'" cursor="pointer"' : '';
      return '<polygon data-face="'+id+'"'+data+' points="'+points(ring)+'" fill="'+color+'" fill-opacity="'+
        (wire || stage===1 || stage===2 ? .57 : 1)+'" stroke="'+outline(id)+'" stroke-width="'+
        (active || focus ? 3.6 : roles && id<2 ? 2.7 : 1.9)+'" stroke-linejoin="round"/>'+
        (options.panelInk?.(id,ring) || '');
    });
    for (const id of new Set([...picked, highlight])) {
      if (id == null || !g.faces[id] || faces.some(f => f.id === id)) continue;
      art.push('<polygon data-back-face="'+id+'" points="'+points(g.faces[id].map(project))+
        '" fill="none" stroke="'+outline(id)+'" stroke-width="3" stroke-dasharray="6 5" pointer-events="none"/>');
    }
    if (feature || hidden || badEdges.length || stage === 2) {
      art.push(structure(g, project, ordered, segments, feature, counted, hidden, badEdges, stage));
    }
    if (labels) art.push(faceLabels(ordered, labels, width, height, options.labelBoxes));
    return art.join('');
  }

  root.PrismScene = {frame};
})(typeof window === 'undefined' ? globalThis : window);
