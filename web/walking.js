// World units are metres. The camera's eye height is added above y (feet).
const radius=.22, stairWall=2.75, top=-1.12, bottom=3.55, depth=3

// Expand the solid footprints once, so the walker can be tested as a point.
function floor(y,x1,x2,z1,z2,solids){
  solids.push([stairWall,stairWall,top,bottom])
  return {
    y, west:x1+radius, east:x2-radius, north:z1+radius, south:z2-radius,
    walls:solids.map(([l,r,n,s])=>[l-radius,r+radius,n-radius,s+radius])
  }
}

const upstairs=floor(0,-4,6.55,-13.05,5,[
  // The garden projects east of the shop. Leave the doorway clear.
  [-4,-.55,-13.5,-5], [4.5,7,-5,5],
  [-4,2.05,-5.45,-5], [3.95,7,-5.45,-5],
  [0,2.25,-10.8,-6.6], [3.75,6,-10.8,-6.6], [1.9,4.1,-13.5,-11.9],
  // Counter, workbench, east and south shelves. West shelves run the full wall.
  [-2.3,1.42,-5,-2.9], [-4.5,-3.02,-1.86,1.62],
  [4.1,4.5,-5,-1.5], [-4,2.25,4.55,5],
  [stairWall,4.5,bottom,bottom] // railing above the bottom landing
])
const cellar=floor(-depth,-3.98,4.5,-5,4.48,[
  [-4,-.75,-5,-3], [.25,2.48,-5,-3], [-.942,.255,-5,-4.52],
  [stairWall,4.5,top,top] // no entry under the stairs
])

export function spawn(){
  return {x:0,y:0,z:3.65,yaw:0,pitch:-.12}
}

// Both floors share the same side wall. Halfway along the run, switch
// which landing is blocked, far enough from either end to avoid a pop.
const level=y=>y < -depth/2 ? cellar : upstairs
const height=(room,x,z)=>x>stairWall && z>top && z<bottom
  ? -depth*(z-top)/(bottom-top) : room.y

export function area({y,z}){
  return level(y)===cellar ? 'cellar' : z < -5 ? 'garden' : 'hall'
}

export function canStand(x,y,z){
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))return false
  const room=level(y)
  return x>=room.west && x<=room.east && z>=room.north && z<=room.south &&
    Math.abs(y-height(room,x,z))<1e-5 &&
    !room.walls.some(([l,r,n,s])=>x>l && x<r && z>n && z<s)
}

export function move(player,dx,dz){
  if(!Number.isFinite(dx)||!Number.isFinite(dz))return
  // Keep each step shorter than the narrowest expanded wall, even after
  // a slow frame. Resolve one axis at a time so glancing hits slide.
  const steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/(radius/2))
  if(!steps)return
  dx/=steps
  dz/=steps
  for(let i=0;i<steps;i++){
    const room=level(player.y)
    let x=Math.max(room.west,Math.min(room.east,player.x+dx))
    for(const [l,r,n,s] of room.walls){
      if(x>l && x<r && player.z>n && player.z<s)x=dx>0 ? l : r
    }
    let z=Math.max(room.north,Math.min(room.south,player.z+dz))
    for(const [l,r,n,s] of room.walls){
      if(x>l && x<r && z>n && z<s)z=dz>0 ? n : s
    }
    if(x===player.x && z===player.z)break
    player.x=x
    player.z=z
    player.y=height(room,x,z)
  }
}
