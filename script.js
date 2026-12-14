const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const modal = $("#modal-backdrop"), content = $("#activity-content"), feedback = $("#quiz-feedback");
const next = $("#modal-next"), canvas = $("#rocket-canvas"), ctx = canvas.getContext("2d");
const clickSound = $("#click-sound"), rocketSound = $("#rocket-sound"), explodeSound = $("#explode-sound");
let soundEnabled = true, activeSubject = "math", questionIndex = 0, selectedAnswer = null, toastTimer;
let devTestMode = false, animationFrame = 0, stars = 4800;
const advancedOptions = { highPerformance:false, persistentGibs:false };
const IGNORED_PROMPT_MARKER = "\\<test>";

const subjectData = {
  math:{kicker:"Math + Science activity",title:"Fuel the mission",intro:"Use numbers, mass, and motion to keep the rocket on a safe flight path.",type:"fuel",questions:[
    ["A tank adds 1,800 kg of fuel but only 600 kg is useful propellant. What matters most?",["The fuel-to-mass balance","The tank color","The launch temperature"],0,"Every kilogram must create more useful speed than the mass it adds."],
    ["The rocket loses mass while thrust stays steady. What happens to acceleration?",["It increases","It becomes zero","It decreases"],0,"With the same force and less mass, F = ma gives more acceleration."],
    ["The engine adds 4,000 m/s of motion while drag removes 1,200 m/s. What is left before gravity?",["2,800 m/s","5,200 m/s","1,200 m/s"],0,"Subtract opposing drag from the useful velocity contribution."],
    ["Which profile gives the best chance of reaching orbit?",["A steady climb with a planned turn","A vertical sprint with no guidance","A heavy rocket with no fuel reserve"],0,"A controlled gravity turn shares energy between height and sideways orbital speed."]
  ]},
  reading:{kicker:"Reading + Writing activity",title:"Decode the research",intro:"Read each mission note like a scientist and choose the claim supported by evidence.",type:"research",questions:[
    ["The shield glowed orange, but its temperature stayed below the tile limit. What does this support?",["The shield is designed to radiate heat","The tiles were made of ice","The glow proves failure"],0,"The measured limit is evidence; color alone is not a temperature reading."],
    ["A report says a wide fin reduced wobble in a wind test. Which conclusion is strongest?",["The fin improved stability in that test","The fin guarantees a perfect launch","The fin made the rocket lighter"],0,"A good conclusion matches the exact test conditions."],
    ["Which sentence is the clearest evidence-based revision?",["The rocket rose 420 m in 12 seconds.","The rocket was awesome and fine.","Everyone knows this design is best."],0,"Specific measurements let another crew check the claim."],
    ["A careful mission log includes a mistake because it helps future crews...",["repeat useful tests and avoid the same error","make the report more exciting","hide what was uncertain"],0,"Honest records turn one mission into knowledge for the next."]
  ]},
  engineering:{kicker:"Engineering + Tech activity",title:"Build the launch plan",intro:"Test systems, order the work, and choose designs that make the vehicle safer.",type:"sequence",questions:[
    ["What should happen before an engine ignition test?",["Secure the vehicle and clear the area","Open every fuel valve","Remove guidance"],0,"Engineering starts by controlling hazards and defining a safe test."],
    ["A rocket wobbles in a wind tunnel. What should be tested first?",["Adjust fins and measure stability again","Add random nose weight","Paint the windows"],0,"Fins change aerodynamic stability and can be measured."],
    ["Why eject side boosters after their propellant is used?",["Drop dead mass and improve efficiency","Make the rocket look smaller","Stop the main engine"],0,"Staging stops the vehicle carrying empty hardware."],
    ["Which design cycle is strongest?",["Build, test, measure, improve","Guess, launch, ignore data","Copy, launch, never inspect"],0,"Engineering uses evidence from every test."]
  ]},
  history:{kicker:"History + Teamwork activity",title:"Join the crew",intro:"Mission history shows that breakthroughs happen when teams communicate and share responsibility.",type:"crew",questions:[
    ["A navigator spots a course error while the pilot is busy. What should happen?",["Call it out clearly and suggest a correction","Stay silent","Change the plan secretly"],0,"Shared information lets the crew make a safe decision."],
    ["Which habit matches a strong mission debrief?",["Credit the team and study wins and mistakes","Celebrate only the loudest person","Delete failures"],0,"The full record makes future missions safer."],
    ["Why do agencies keep detailed checklists?",["They coordinate complex steps under pressure","They replace all training","They fly the rocket alone"],0,"Checklists support memory and communication."],
    ["A new crew member has a different idea. The best response is to...",["listen, test it, and compare evidence","dismiss it","accept it without testing"],0,"Respectful testing lets the best idea win for the right reasons."]
  ]}
};

const astronautStories = [
  {
    name: "Neil Armstrong",
    era: "Apollo 11 · 1969",
    role: "Engineer · test pilot · lunar explorer",
    source: "https://www.nasa.gov/humans-in-space/astronauts/former-astronauts/former-astronaut-neil-a-armstrong/",
    body: [
      "Before Apollo 11, Neil Armstrong learned to fly as a naval aviator and became a research pilot. He tested aircraft that pushed the limits of speed and altitude, building the calm decision-making that spaceflight would demand.",
      "On July 20, 1969, Armstrong commanded the lunar module Eagle as it descended toward the Moon. He and Buzz Aldrin stepped onto the lunar surface while Michael Collins orbited above in Columbia.",
      "Armstrong’s story shows how math, engineering, practice, and teamwork turn a difficult journey into a safe mission. The historic step was one moment in a much longer chain of careful preparation."
    ]
  },
  {
    name: "Sally Ride",
    era: "STS-7 · 1983",
    role: "Physicist · mission specialist · educator",
    source: "https://www.nasa.gov/former-astronaut-sally-ride/",
    body: [
      "Sally Ride studied physics and joined NASA’s astronaut class in 1978. Her scientific training helped her prepare for the Space Shuttle’s experiments, robotic arm, and satellite operations.",
      "On June 18, 1983, Ride launched aboard Space Shuttle Challenger and became the first American woman to fly in space. During the mission, the crew deployed communications satellites and conducted experiments in orbit.",
      "After leaving NASA, Ride kept making space science welcoming to young people by writing science books and creating educational programs. Her mission continued on Earth: help the next generation ask bigger questions."
    ]
  },
  {
    name: "Mae Jemison",
    era: "STS-47 · 1992",
    role: "Physician · engineer · science mission specialist",
    source: "https://www.nasa.gov/former-astronaut-mae-c-jemison/",
    body: [
      "Mae Jemison connected many subjects into one career. She studied chemical engineering and African American studies, earned a medical degree, worked as a doctor, and served as a Peace Corps medical officer before joining NASA.",
      "In 1992, Jemison flew aboard Space Shuttle Endeavour as a mission specialist. The crew ran Spacelab-J experiments on topics including motion sickness, frog fertilization, and bone cells in microgravity.",
      "Jemison’s journey is a reminder that there is no single route to space. Curiosity can move between biology, medicine, engineering, history, and human stories—and all of those subjects can help a mission."
    ]
  },
  {
    name: "Ellen Ochoa",
    era: "STS-56 · 1993",
    role: "Optical-systems engineer · astronaut · leader",
    source: "https://www.nasa.gov/former-astronaut-ellen-ochoa/",
    body: [
      "Ellen Ochoa worked on optical systems that helped computers process and recognize information. Her engineering research became part of the problem-solving toolkit she brought to NASA.",
      "In 1993, Ochoa flew aboard Space Shuttle Discovery on STS-56 and became the first Hispanic woman to travel to space. The mission studied how the Sun affects Earth and its atmosphere.",
      "Ochoa later flew four space missions and became the first Hispanic director of Johnson Space Center. Her story connects careful research on Earth with exploration far above it."
    ]
  }
];

const config={hullColor:"#f3f6eb",fin:"delta",nose:"shuttle",engine:"scout",payload:600,finish:"matte",winglet:"standard",heatshield:"ceramic",nozzle:"sea",landingGear:"standard",antenna:"short",windows:"panoramic",booster:"standard",payloadBay:"science",guidance:"basic",destination:"earthOrbit"};
const engines={scout:{thrust:138000,dry:1200,fuel:6500,burn:245,drag:.42,stability:1},heavy:{thrust:190000,dry:1880,fuel:7800,burn:330,drag:.5,stability:.9},precision:{thrust:122000,dry:1320,fuel:5600,burn:175,drag:.32,stability:1.12}};
const parts={
 finish:{matte:[0,1,"#f8fbf0"],gloss:[35,.96,"#d7f0ed"],carbon:[-25,.92,"#526a70"]},winglet:{standard:[0,1,0],active:[22,.92,6],micro:[-14,1.04,-4]},
 heatshield:{ceramic:[0,1,"#f4f3df"],ablative:[70,.94,"#cf8067"],carbon:[-18,.98,"#3a4c55"]},nozzle:{sea:[0,1,1],vacuum:[30,1.02,1.08],highThrust:[58,1.01,1.15]},
 landingGear:{standard:[0,1,1],reinforced:[60,1.02,1.35],lightweight:[-20,.99,.78]},antenna:{short:[0,1,5],relay:[18,1.02,15],flush:[-8,.98,2]},
 windows:{panoramic:[0,1,4],compact:[-15,.98,2],science:[28,1.02,6]},booster:{standard:[0,1,1,0],extended:[180,1.04,1.22,5],compact:[-70,.97,.78,-4]},
 payloadBay:{science:[0,1,1],cargo:[90,1.04,1.18],empty:[-45,.96,.72]},guidance:{basic:[0,1,1,"#f3c969"],precision:[44,.97,1.18,"#7fc7c9"],autonomous:[86,1.01,1.08,"#7fc7c9"]}
};
const upgradeData={thrust:[[1200,1.25],[1800,1.6],[2600,2.1]],fuel:[[1000,1.3],[1600,1.75],[2400,2.4]],shield:[[800,.72],[1400,.52],[2200,.34]]};
const destinations={earthOrbit:{label:"Earth orbit",distance:"400 km",target:24000,radius:48,color:"#84bfc2",gravity:9.81,duration:0},moon:{label:"Moon",distance:"384,400 km",target:150000,radius:34,color:"#b7c0ba",gravity:1.62,duration:12},mars:{label:"Mars",distance:"225 million km",target:280000,radius:39,color:"#d8a17f",gravity:3.71,duration:18},jupiter:{label:"Jupiter",distance:"628 million km",target:430000,radius:58,color:"#c5a28c",gravity:24.79,duration:24}};
let upgrades={thrust:0,fuel:0,shield:0};
const sim={launched:false,exploded:false,status:"READY ON PAD",phase:"launch",altitude:0,velocity:0,fuel:0,peak:0,time:0,last:0,camera:0,fuelOut:false,noseDive:0,rotation:0,angularVelocity:0,boosters:false,boosterTime:0,cruise:0,landingFuel:0,explosionTime:0,explosionX:0,explosionY:0,groundImpact:false,particles:[],gibs:[]};

function audio(a){if(soundEnabled&&a){a.currentTime=0;a.play().catch(()=>{});}}
function toast(m){$("#toast").textContent=m;$("#toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("#toast").classList.remove("show"),2300);}
function num(n){return Math.round(Math.max(0,n)).toLocaleString();}
async function askMissionAI(question){
  if(question.includes(IGNORED_PROMPT_MARKER))return null;
  const endpoint=window.MISSION_AI_ENDPOINT||"/api/ask";
  const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question})});
  let data={};
  try{data=await response.json();}catch(e){}
  if(!response.ok||data.error)throw new Error(data.error?.message||"Mission AI is offline. Start the Node server or connect a deployed AI endpoint.");
  return data.answer||"Mission AI returned an empty answer.";
}
function initAskUI(){
  const form=$("#ask-form"),input=$("#ask-input"),count=$("#ask-count"),answer=$("#ask-answer"),answerText=$("#ask-answer-text"),error=$("#ask-error"),consolePanel=$(".ask-console"),submit=$("#ask-submit");
  if(!form||!input)return;
  const updateCount=()=>{if(count)count.textContent=input.value.length+" / 600";};
  listen(input,"input",updateCount);
  listenAll(".ask-suggestion","click",e=>{input.value=e.currentTarget.dataset.question||"";updateCount();input.focus();});
  listen(form,"submit",async e=>{
    e.preventDefault();
    const question=input.value.trim();
    if(!question)return;
    if(answer)answer.hidden=true;
    if(error){error.hidden=true;error.textContent="";}
    if(consolePanel)consolePanel.classList.add("is-busy");
    if(submit){submit.disabled=true;submit.querySelector("span").textContent="Thinking...";}
    try{
      const text=await askMissionAI(question);
      if(text===null)return;
      if(answerText)answerText.textContent=text;
      if(answer)answer.hidden=false;
    }catch(err){
      if(error){error.textContent=err.message||"Mission AI could not answer right now.";error.hidden=false;}
    }finally{
      if(consolePanel)consolePanel.classList.remove("is-busy");
      if(submit){submit.disabled=false;submit.querySelector("span").textContent="Ask Mission AI";}
    }
  });
  updateCount();
}
function initAstronautStories(){
  const backdrop=$("#story-backdrop"),close=$("#story-close"),title=$("#story-title"),kicker=$("#story-kicker"),meta=$("#story-meta"),body=$("#story-body"),source=$("#story-source");
  if(!backdrop||!close||!title||!body)return;
  const closeStory=()=>{backdrop.hidden=true;};
  listenAll("[data-astronaut-story]","click",e=>{
    const story=astronautStories[Number(e.currentTarget.dataset.astronautStory)];
    if(!story)return;
    kicker.textContent="Mission log // real astronaut";
    title.textContent=story.name;
    meta.textContent=story.era+" · "+story.role;
    body.replaceChildren(...story.body.map(paragraph=>{const p=document.createElement("p");p.textContent=paragraph;return p;}));
    if(source){source.href=story.source;source.textContent="Read the NASA biography ";const arrow=document.createElement("span");arrow.textContent="↗";source.appendChild(arrow);}
    backdrop.hidden=false;
    close.focus();
  });
  listen(close,"click",closeStory);
  listen(backdrop,"click",e=>{if(e.target===backdrop)closeStory();});
  listen(document,"keydown",e=>{if(e.key==="Escape"&&!backdrop.hidden)closeStory();});
}
function stats(){const e=engines[config.engine],v=Object.keys(parts).map(k=>parts[k][config[k]]),prod=(a,i=1)=>v.reduce((n,x)=>n*x[i],a);return{thrust:e.thrust*parts.nozzle[config.nozzle][2]*parts.booster[config.booster][2]*(upgrades.thrust?upgradeData.thrust.slice(0,upgrades.thrust).reduce((n,x)=>n*x[1],1):1),dry:e.dry+v.reduce((n,x)=>n+x[0],0)+upgrades.thrust*45+upgrades.fuel*55+upgrades.shield*40,fuel:e.fuel*(upgrades.fuel?upgradeData.fuel.slice(0,upgrades.fuel).reduce((n,x)=>n*x[1],1):1),drag:prod(e.drag)*(upgrades.shield?upgradeData.shield.slice(0,upgrades.shield).reduce((n,x)=>n*x[1],1):1),payload:config.payload*parts.payloadBay[config.payloadBay][2]};}
function updateBuild(){const s=stats();$("#payload-value").textContent=num(config.payload)+" kg";$("#dry-mass").textContent=num(s.dry)+" kg";$("#fuel-load").textContent=num(s.fuel)+" kg";}
function updateUpgrades(){$("#star-count").textContent=num(stars);$$("[data-upgrade]").forEach(i=>{const t=i.dataset.upgrade,l=upgrades[t],n=upgradeData[t][l],buy=i.querySelector(".upgrade-buy"),refund=i.querySelector(".upgrade-refund");i.querySelector(".upgrade-tier").textContent=l>=3?"Tier 3 / 3 · Maxed":"Tier "+l+" / 3 · Ready";buy.disabled=!n||stars<n[0];buy.querySelector("span").textContent=n?num(n[0]):"MAX";refund.hidden=!l;i.classList.toggle("maxed",l>=3);});}
function buyUpgrade(t){const u=upgradeData[t][upgrades[t]];if(!u||stars<u[0])return toast("Complete activities to earn more stars.");stars-=u[0];upgrades[t]++;updateUpgrades();updateBuild();resetSimulation();toast("Upgrade installed: Tier "+upgrades[t]);}
function refundUpgrade(t){if(!upgrades[t])return;const n=upgradeData[t].slice(0,upgrades[t]).reduce((a,x)=>a+x[0],0);stars+=n;upgrades[t]=0;updateUpgrades();updateBuild();resetSimulation();toast("Refunded "+num(n)+" stars.");}

function renderQuestion(){const s=subjectData[activeSubject],q=s.questions[questionIndex];$("#modal-kicker").textContent=s.kicker+" · Question "+(questionIndex+1)+" of 4";$("#modal-title").textContent=s.title;$(".modal-intro").textContent=s.intro;selectedAnswer=null;next.disabled=true;next.querySelector("span").textContent="Check my answer";feedback.textContent="";feedback.className="quiz-feedback";const box=document.createElement("div");box.className="activity-panel question-activity "+s.type;box.innerHTML="<div class='activity-meter'><span>Mission challenge "+(questionIndex+1)+"/4</span><span>"+s.type+"</span></div><h3>"+q[0]+"</h3><div class='activity-options'></div><small class='activity-hint'>Choose the answer supported by the mission evidence.</small>";q[1].forEach((a,i)=>{const b=document.createElement("button");b.type="button";b.className="activity-option";b.dataset.answer=i;b.innerHTML="<span class='option-letter'>"+String.fromCharCode(65+i)+"</span><span>"+a+"</span>";box.querySelector(".activity-options").appendChild(b);});content.replaceChildren(box);}
function openActivity(k){activeSubject=k;questionIndex=0;modal.hidden=false;renderQuestion();}
function closeActivity(){modal.hidden=true;}
function checkQuestion(){const q=subjectData[activeSubject].questions[questionIndex];if(selectedAnswer===null)return;if(selectedAnswer!==q[2]){feedback.textContent=q[3];feedback.className="quiz-feedback";return;}feedback.textContent="Correct. "+q[3];feedback.className="quiz-feedback correct";next.disabled=true;setTimeout(()=>{if(questionIndex<3){questionIndex++;renderQuestion();}else{const c=$("[data-subject='"+activeSubject+"']");c.classList.add("complete");const n=$$(".subject-card.complete").length;$("#progress-percent").textContent=Math.min(100,68+n*8)+"%";$(".status-track-fill").style.width=Math.min(100,68+n*8)+"%";stars+=120;updateUpgrades();closeActivity();toast("Subject complete · +120 stars");if(n===4)revealLab(false,false);}},380);}
function revealLab(scroll,dev){
  devTestMode=dev;
  const launchSection=$("#launch-lab");
  if(!launchSection)return;
  launchSection.hidden=false;
  launchSection.removeAttribute("hidden");
  launchSection.style.display="block";
  $("#launch-eyebrow").innerHTML="<span class='eyebrow-dot'></span> "+(dev?"Developer flight test unlocked":"All questions complete · Mission ready");
  if(scroll)setTimeout(()=>launchSection.scrollIntoView({behavior:"smooth",block:"start"}),30);
}

function resetSimulation(){cancelAnimationFrame(animationFrame);const s=stats();Object.assign(sim,{launched:false,exploded:false,status:"READY ON PAD",phase:"launch",altitude:0,velocity:0,fuel:s.fuel,peak:0,time:0,last:0,camera:0,fuelOut:false,noseDive:0,rotation:0,angularVelocity:0,boosters:false,boosterTime:0,cruise:0,landingFuel:0,explosionTime:0,groundImpact:false,particles:[],gibs:[]});$("#flight-status").textContent=sim.status;$("#launch-button span").textContent="Launch rocket";updateFlightControls();updateTelemetry();draw();}
function launchRocket(){if(sim.launched&&!sim.exploded)return;resetSimulation();sim.launched=true;sim.velocity=8;sim.status="ASCENDING";sim.last=performance.now();$("#flight-status").textContent=sim.status;$("#launch-button span").textContent="In flight";$("#fast-forward").disabled=false;audio(rocketSound);animationFrame=requestAnimationFrame(run);}
function startNoseDive(){if(sim.fuelOut)return;sim.fuelOut=true;sim.phase="descent";sim.status="FUEL OUT · NOSE DIVE";toast("Fuel depleted · nose dive engaged.");}
function triggerExplosion(ground){if(sim.exploded)return;sim.exploded=true;sim.groundImpact=ground;sim.status=ground?"GROUND IMPACT":"VEHICLE BREAKUP";sim.explosionTime=0;const p=rocketPosition();sim.explosionX=p.x;sim.explosionY=ground?cameraFrame().horizon-15:p.y;audio(explodeSound);rocketSound.pause();rocketSound.currentTime=0;const colors=["#ffd477","#ef785c","#dceceb","#e8eee1"];sim.particles=Array.from({length:32},(_,i)=>{const a=Math.PI*2*i/32+Math.random()*.2,v=60+Math.random()*170;return{x:sim.explosionX,y:sim.explosionY,vx:Math.cos(a)*v,vy:Math.sin(a)*v-70,size:2+Math.random()*5,alpha:1,color:colors[i%4]};});const gc=["#dceceb","#8fa9aa","#263d48","#e8794f","#c9d8d1"],gt=["panel","fin","tile","strut","nozzle"];sim.gibs=Array.from({length:advancedOptions.highPerformance?34:16},(_,i)=>{const a=Math.PI*2*i/16+Math.random()*.16,v=45+Math.random()*135,w=3+Math.random()*7,h=2+Math.random()*9;return{x:sim.explosionX,y:sim.explosionY,vx:Math.cos(a)*v,vy:Math.sin(a)*v-35,width:w,height:h,radius:Math.max(w,h)*.7,mass:.6+Math.random()*2.4,restitution:.26+Math.random()*.28,friction:.42+Math.random()*.34,airDrag:.35+Math.random()*.45,rotation:Math.random()*6.28,spin:(Math.random()-.5)*8,grounded:false,alpha:1,type:gt[i%5],color:gc[i%5]};});$("#flight-status").textContent=sim.status;animationFrame=requestAnimationFrame(run);}
function updateRocketRotation(dt){
  const falling=sim.phase==="descent"||sim.phase==="landing";
  const airflow=Math.min(4,sim.velocity/55);
  const torque=falling?.65+airflow*.12-sim.rotation*.04-sim.angularVelocity*(.9+airflow*.3):-sim.rotation*6-sim.angularVelocity*5;
  sim.angularVelocity+=torque*dt;
  sim.rotation+=sim.angularVelocity*dt;
  if(falling)sim.rotation=Math.max(-.25,Math.min(1.15,sim.rotation));
  if(!falling&&Math.abs(sim.rotation)<.002&&Math.abs(sim.angularVelocity)<.002){sim.rotation=0;sim.angularVelocity=0;}
}
function run(now){
  if(!sim.launched&&!sim.exploded)return;
  const real=Math.min((now-sim.last)/1000,.05);
  sim.last=now;
  const speedMultiplier=$("#fast-forward").getAttribute("aria-pressed")==="true"?3:1;
  const dt=Math.min(real*speedMultiplier,.08);

  if(sim.exploded){
    sim.explosionTime+=real;
    sim.time+=real;
    sim.particles.forEach(p=>{
      p.x+=p.vx*real;
      p.y+=p.vy*real;
      p.vy+=90*real;
      p.alpha=Math.max(0,p.alpha-real*.55);
    });
    sim.gibs.forEach(g=>{
      const airDrag=Math.exp(-g.airDrag*real/g.mass);
      g.vx*=airDrag;
      g.vy*=airDrag;
      g.vy+=145*real;
      g.x+=g.vx*real;
      g.y+=g.vy*real;
      g.rotation+=g.spin*real;
      if(advancedOptions.highPerformance||advancedOptions.persistentGibs)g.alpha=1;
      else g.alpha=Math.max(0,g.alpha-real*.12);
      const ground=cameraFrame().horizon;
      const contact=ground-g.radius;
      if(g.y>=contact){
        g.y=contact;
        if(Math.abs(g.vy)>16&&!g.grounded){
          g.vy=-Math.abs(g.vy)*g.restitution;
          g.spin*=.86;
        }else{
          g.vy=0;
          g.grounded=true;
        }
        g.vx*=Math.max(0,1-g.friction*real*9);
        g.spin*=Math.max(0,1-g.friction*real*6);
      }
    });
    draw();
    if(sim.explosionTime<5.8||advancedOptions.highPerformance||advancedOptions.persistentGibs)animationFrame=requestAnimationFrame(run);
    return;
  }

  const destination=dest();
  if(sim.phase==="cruise"){
    sim.cruise+=dt;
    sim.altitude=destination.target*(.78+Math.min(1,sim.cruise/Math.max(1,destination.duration))*.22);
    sim.velocity=7800;
    if(sim.cruise>=destination.duration){
      sim.phase="landing";
      sim.landingFuel=100;
      sim.velocity=18;
      sim.status="LANDING APPROACH";
    }
  }else if(sim.phase==="landing"){
    sim.landingFuel=Math.max(0,sim.landingFuel-dt*7);
    sim.velocity=Math.min(90,Math.max(12,sim.velocity+destination.gravity*dt));
    sim.altitude=Math.max(destination.target*.78,sim.altitude-sim.velocity*dt);
    if(sim.landingFuel<=0||sim.velocity>78){
      sim.velocity=0;
      triggerExplosion(true);
    }else if(sim.altitude<=destination.target*.78+4){
      sim.altitude=destination.target*.78;
      sim.velocity=0;
      sim.phase="arrived";
      sim.status="LANDED ON "+destination.label.toUpperCase();
      $("#fast-forward").disabled=true;
      toast("Touchdown confirmed.");
    }
  }else if(sim.phase==="arrived"){
    sim.velocity=0;
    updateTelemetry();
    draw();
    return;
  }else if(sim.phase==="descent"){
    const gravity=sim.altitude>9000?1.4:9.81;
    sim.noseDive=Math.min(1.1,sim.noseDive+dt*.62);
    sim.velocity=Math.min(260,sim.velocity+(gravity+18)*dt);
    sim.altitude=Math.max(0,sim.altitude-sim.velocity*dt);
    if(sim.altitude<=0){
      sim.altitude=0;
      sim.velocity=0;
      triggerExplosion(true);
    }
  }else{
    const s=stats();
    const atmosphere=Math.exp(-sim.altitude/8500);
    const mass=s.dry+s.payload+sim.fuel;
    const gravity=sim.altitude>9000?1.4:9.81;
    const thrust=sim.fuel>0?s.thrust*(sim.boosters?.72:1):0;
    const drag=.5*atmosphere*s.drag*.18*sim.velocity*sim.velocity;
    const acceleration=Math.max(-30,thrust/mass-gravity-drag/mass);

    if(sim.fuel>0){
      sim.fuel=Math.max(0,sim.fuel-engines[config.engine].burn*dt);
    }
    sim.velocity=Math.max(0,sim.velocity+acceleration*dt);
    sim.altitude=Math.max(0,sim.altitude+sim.velocity*dt);
    sim.peak=Math.max(sim.peak,sim.altitude);

    if(!sim.boosters&&sim.altitude>=6500){
      sim.boosters=true;
      sim.boosterTime=0;
      toast("Side boosters ejected at 6.5 km.");
    }
    if(sim.fuel<=0){
      sim.fuel=0;
      startNoseDive();
    }else if(sim.altitude>=destination.target){
      sim.phase="cruise";
      sim.cruise=0;
      sim.status="COASTING TO "+destination.label.toUpperCase();
    }
  }

  updateRocketRotation(dt);
  sim.time+=dt;
  if(sim.boosters)sim.boosterTime+=dt;
  const cameraTarget=Math.max(0,sim.altitude-650);
  sim.camera=cameraTarget;
  if(sim.groundImpact)sim.camera*=Math.max(0,1-dt*8);
  updateTelemetry();
  draw();
  animationFrame=requestAnimationFrame(run);
}
function dest(){return destinations[config.destination];}
function cameraFrame(){const h=canvas.clientHeight||450,base=h-66,cam=Math.min(sim.camera,10000000);return{horizon:Math.min(h+260,Math.max(h*.26,base+cam*.02)),base};}
function rocketPosition(){const w=canvas.clientWidth||840,h=canvas.clientHeight||450,f=cameraFrame(),relativeAltitude=Math.max(0,sim.altitude-sim.camera),altitudeTrace=Math.min(h*.16,sim.altitude*.004),altitudeScale=Math.min(h*.72,40+Math.log10(1+relativeAltitude)*92+altitudeTrace),y=f.horizon-altitudeScale;return{x:w/2,y:sim.exploded?sim.explosionY:y};}
function updateTelemetry(){const s=stats(),displayVelocity=sim.altitude<=0||sim.groundImpact?0:sim.velocity;$("#telemetry-altitude").textContent=num(sim.altitude)+" m";$("#telemetry-velocity").textContent=Math.round(displayVelocity)+" m/s";$("#telemetry-fuel").textContent=(s.fuel?Math.round(sim.fuel/s.fuel*100):0)+"%";$("#telemetry-peak").textContent=num(sim.peak)+" m";$("#sim-time").textContent="T+ "+String(Math.floor(sim.time/60)).padStart(2,"0")+":"+String(Math.floor(sim.time%60)).padStart(2,"0");}
function updateFlightControls(){const b=$("#fast-forward");b.disabled=!sim.launched||sim.exploded||sim.phase==="arrived";b.querySelector(".fast-forward-label").textContent=b.getAttribute("aria-pressed")==="true"?"Fast forward engaged · 3x":"Fast forward";}

function wrap(value,size){return ((value%size)+size)%size;}
function sky(w,h,f){
  const g=ctx.createLinearGradient(0,0,0,f.horizon);
  g.addColorStop(0,"#07131f");g.addColorStop(.5,"#16364a");g.addColorStop(1,"#79aeb0");
  ctx.fillStyle=g;ctx.fillRect(0,0,w,f.horizon);
  ctx.fillStyle="#122d36";ctx.fillRect(0,f.horizon,w,h-f.horizon);
  const verticalScroll=sim.camera*.35+sim.time*(20+Math.max(0,sim.velocity)*.2+sim.altitude*.0015);
  const lateralDrift=sim.time*(18+sim.velocity*.18+sim.altitude*.0008);
  const starHeight=Math.max(100,h*.82);
  for(let i=0;i<80;i++){
    const parallax=.28+(i%4)*.13;
    const x=wrap(i*97+31+lateralDrift*(.5+(i%3)*.15),w);
    const y=wrap(i*53+17-verticalScroll*parallax,starHeight);
    ctx.fillStyle="rgba(215,235,229,"+(.2+(i*13%50)/100)+")";
    ctx.fillRect(x,y,i%7===0?2:1,i%7===0?2:1);
  }
  const moonY=80-Math.min(h*.38,sim.camera*.012);
  ctx.fillStyle="#e7e3c7";ctx.beginPath();ctx.arc(w*.8,moonY,32,0,6.28);ctx.fill();
}
function speedLines(w,h){
  const altitudeIntensity=Math.min(1,sim.altitude/9000);
  const velocityIntensity=Math.min(1,sim.velocity/900);
  const intensity=Math.min(1.8,altitudeIntensity*.75+velocityIntensity*1.05);
  if(intensity<.08)return;
  const count=Math.floor(5+intensity*28+(advancedOptions.highPerformance?18:0));
  const drift=sim.time*(70+sim.velocity*.7+sim.altitude*.003);
  ctx.save();
  ctx.globalAlpha=.18+.3*Math.min(1,intensity);
  ctx.strokeStyle="#c9e5dc";
  ctx.lineWidth=1;
  for(let i=0;i<count;i++){
    const x=(i*137+drift*(.55+(i%4)*.12))%w;
    const y=34+wrap(i*71-drift*.18,Math.max(40,h*.72));
    const length=5+intensity*(12+(i%5)*5);
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(x,y+length);
    ctx.stroke();
  }
  ctx.restore();
}
function pad(w,h,f){
  if(f.horizon>=h)return;
  ctx.fillStyle="#17313a";
  ctx.fillRect(0,f.horizon,w,h-f.horizon);
  ctx.fillStyle="#506b6b";
  ctx.fillRect(w*.27,f.horizon+14,w*.46,6);
  ctx.fillStyle="#2e4b50";
  ctx.fillRect(w*.43,f.horizon-16,w*.14,16);
  const foregroundShift=sim.camera*.28+sim.time*(52+sim.velocity*.24);
  ctx.strokeStyle="rgba(195,220,205,.28)";
  ctx.lineWidth=1;
  for(let i=0;i<8;i++){
    const y=f.horizon+24+wrap(i*86-foregroundShift,h-f.horizon+100);
    ctx.beginPath();
    ctx.moveTo(0,y);
    ctx.lineTo(w,y);
    ctx.stroke();
  }
  for(let i=-2;i<12;i++){
    const x=i*w*.12+wrap(foregroundShift*.8,60);
    ctx.beginPath();
    ctx.moveTo(w*.5,f.horizon+16);
    ctx.lineTo(x,h+30);
    ctx.stroke();
  }
}
function smoke(x,y,t){for(let i=0;i<12;i++){ctx.fillStyle="rgba(214,224,211,"+Math.max(.02,.22-i*.012)+")";ctx.beginPath();ctx.arc(x+Math.sin(t*.7+i*1.8)*(8+i*2),y+i*4,6+i*1.5,0,6.28);ctx.fill();}}
function drawBooster(x,y,drop,side){ctx.save();ctx.translate(x,y);ctx.rotate(side*.05+drop*side*.18);ctx.fillStyle="#dfe8df";ctx.fillRect(-8,-26,16,78);ctx.fillStyle="#ef785c";ctx.fillRect(-8,22,16,10);if(sim.launched&&!sim.boosters){ctx.fillStyle="#ffd477";ctx.beginPath();ctx.moveTo(-5,52);ctx.lineTo(0,78);ctx.lineTo(5,52);ctx.fill();}ctx.restore();}
function drawHighDetailRocketTexture(){
  ctx.save();
  ctx.globalAlpha=.22;
  ctx.strokeStyle="#243b45";
  ctx.lineWidth=.7;
  for(let row=0;row<7;row++){const y=-34+row*10;ctx.beginPath();ctx.moveTo(-24,y);ctx.lineTo(24,y);ctx.stroke();}
  for(let col=-2;col<3;col++){ctx.beginPath();ctx.moveTo(col*9,-38);ctx.lineTo(col*9,34);ctx.stroke();}
  ctx.fillStyle="#e8f2e5";
  for(let i=0;i<18;i++)ctx.fillRect(-20+(i*13)%40,-36+((i*17)%68),1,1);
  ctx.restore();
}
function drawRealisticFlame(){
  const flame=ctx.createLinearGradient(0,84,0,148);
  flame.addColorStop(0,"rgba(255,248,201,.98)");
  flame.addColorStop(.28,"rgba(255,196,75,.95)");
  flame.addColorStop(.68,"rgba(239,93,54,.72)");
  flame.addColorStop(1,"rgba(80,156,190,0)");
  ctx.save();ctx.globalAlpha=.9;ctx.fillStyle=flame;
  for(let i=0;i<3;i++){const x=-10+i*10,sway=Math.sin(sim.time*18+i*2.3)*5;ctx.beginPath();ctx.moveTo(x-5,84);ctx.bezierCurveTo(x-12,105+sway,x-8,125-sway,x,148);ctx.bezierCurveTo(x+8,125+sway,x+12,105-sway,x+5,84);ctx.closePath();ctx.fill();}
  ctx.restore();
}
function drawRocket(x,y,flying){const wing=parts.winglet[config.winglet],shield=parts.heatshield[config.heatshield],win=parts.windows[config.windows],ant=parts.antenna[config.antenna],boost=parts.booster[config.booster];const launchShake=sim.launched?Math.max(0,1-sim.time/3.8):0,flightEnergy=sim.launched&&!sim.exploded?Math.min(1,.18+Math.abs(sim.velocity)/260):0,ambientShake=.35+flightEnergy*1.25,shakeX=Math.sin(sim.time*43)*ambientShake+Math.sin(sim.time*87+1.4)*ambientShake*.32+Math.sin(sim.time*52)*2.4*launchShake,shakeY=Math.sin(sim.time*57+1)*ambientShake*.72+Math.sin(sim.time*71)*ambientShake*.24+Math.sin(sim.time*68+1)*1.6*launchShake;ctx.save();ctx.translate(x+shakeX,y+shakeY);ctx.rotate(sim.rotation);const distanceScale=Math.max(.62,1-Math.min(.38,sim.altitude/Math.max(1,dest().target)*.38));ctx.scale(distanceScale,distanceScale);const drop=sim.boosters?Math.min(1,sim.boosterTime*1.7):0;if(!sim.boosters||drop<1){drawBooster(-52-boost[3],26+drop*38,drop,-1);drawBooster(52+boost[3],26+drop*38,drop,1);}ctx.fillStyle=config.hullColor;ctx.beginPath();ctx.moveTo(-26,-40);ctx.quadraticCurveTo(0,-83,26,-40);ctx.lineTo(26,42);ctx.lineTo(-26,42);ctx.closePath();ctx.fill();ctx.strokeStyle="#344c57";ctx.stroke();if(advancedOptions.highPerformance)drawHighDetailRocketTexture();ctx.fillStyle=shield[2];ctx.fillRect(-25,-2,50,10);ctx.fillStyle="rgba(122,222,222,.78)";for(let i=0;i<win[2];i++){ctx.beginPath();ctx.arc(-12+(i%4)*8,16+Math.floor(i/4)*9,3,0,6.28);ctx.fill();}ctx.fillStyle="#435c64";ctx.fillRect(-34,28,68,10);const span=(config.fin==="wide"?44:config.fin==="swept"?35:39)+wing[2];ctx.fillStyle="#70878a";ctx.beginPath();ctx.moveTo(-22,27);ctx.lineTo(-span,56);ctx.lineTo(-25,57);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(22,27);ctx.lineTo(span,56);ctx.lineTo(25,57);ctx.closePath();ctx.fill();ctx.fillStyle="#263d48";ctx.fillRect(-18,40,36,18);ctx.fillStyle="#e8794f";ctx.fillRect(-16,53,10,14);ctx.fillRect(6,53,10,14);ctx.strokeStyle="#78939a";ctx.beginPath();ctx.moveTo(0,-42);ctx.lineTo(0,-42-ant[2]);ctx.stroke();ctx.fillStyle=parts.guidance[config.guidance][3];ctx.beginPath();ctx.arc(0,-46-ant[2],3,0,6.28);ctx.fill();ctx.fillStyle="#e7eee2";ctx.fillRect(-17,64,8,23);ctx.fillRect(9,64,8,23);if(flying&&sim.phase==="launch"&&sim.fuel>0&&!sim.fuelOut){ctx.fillStyle="#ffd477";ctx.beginPath();ctx.moveTo(-12,87);ctx.lineTo(-6,125+Math.sin(sim.time*12)*7);ctx.lineTo(0,87);ctx.fill();ctx.fillStyle="#ef785c";ctx.beginPath();ctx.moveTo(0,87);ctx.lineTo(7,124+Math.cos(sim.time*10)*7);ctx.lineTo(13,87);ctx.fill();}if(advancedOptions.highPerformance&&flying&&sim.fuel>0)drawRealisticFlame();ctx.restore();}
function crashSmoke(x,y,t,a){for(let i=0;i<18;i++){const c=i%6,l=Math.floor(i/6),r=(9+i%4*3+l*2)*(.55+a*.45),px=x+(c-2.5)*8*a+Math.sin(t+i)*8,py=y-l*17-c*4,g=ctx.createRadialGradient(px,py,1,px,py,r);g.addColorStop(0,"rgba(236,239,218,"+a*.3+")");g.addColorStop(.5,"rgba(111,126,119,"+a*.3+")");g.addColorStop(1,"rgba(24,39,43,0)");ctx.fillStyle=g;ctx.beginPath();ctx.arc(px,py,r,0,6.28);ctx.fill();}}
function gibs(a){
  const shield = parts.heatshield[config.heatshield][2];
  const finSpan = config.fin === "wide" ? 44 : config.fin === "swept" ? 35 : 39;
  const boosterScale = parts.booster[config.booster][3];
  const componentSize = {
    panel: [18, 11],
    fin: [finSpan * .72, 19],
    tile: [12, 7],
    strut: [11 + boosterScale, 35 + boosterScale * 2],
    nozzle: [12 + parts.nozzle[config.nozzle][0] * .04, 12]
  };
  sim.gibs.forEach(g=>{
    if(g.alpha<=0)return;
    const base = componentSize[g.type] || componentSize.panel;
    const variation = .86 + ((g.width + g.height) % 5) * .035;
    const width = base[0] * variation;
    const height = base[1] * variation;
    ctx.save();
    ctx.translate(g.x,g.y);
    ctx.rotate(g.rotation);
    ctx.globalAlpha=g.alpha*a;
    ctx.lineWidth=1.2;
    if(g.type==="panel"){
      ctx.fillStyle=config.hullColor;
      ctx.strokeStyle="#344c57";
      ctx.fillRect(-width/2,-height/2,width,height);
      ctx.strokeRect(-width/2,-height/2,width,height);
      ctx.fillStyle=parts.finish[config.finish][2];
      ctx.fillRect(-width*.46,-1,width*.92,2);
      ctx.fillStyle="#7acfd0";
      ctx.beginPath();ctx.arc(width*.35,0,Math.max(1.2,height*.22),0,6.28);ctx.fill();
    }else if(g.type==="fin"){
      ctx.fillStyle="#70878a";ctx.strokeStyle="#344c57";
      ctx.beginPath();ctx.moveTo(-width/2,height/2);ctx.lineTo(width*.32,-height/2);ctx.lineTo(width/2,height/2);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#e8794f";ctx.fillRect(-width*.22,height*.08,width*.44,Math.max(1.5,height*.3));
    }else if(g.type==="tile"){
      ctx.fillStyle=shield;ctx.strokeStyle="#8a9c9b";
      ctx.fillRect(-width/2,-height/2,width,height);ctx.strokeRect(-width/2,-height/2,width,height);
      ctx.strokeStyle="rgba(55,76,82,.65)";ctx.beginPath();ctx.moveTo(-width*.2,-height/2);ctx.lineTo(-width*.2,height/2);ctx.moveTo(width*.2,-height/2);ctx.lineTo(width*.2,height/2);ctx.stroke();
    }else if(g.type==="strut"){
      ctx.fillStyle="#dfe8df";ctx.strokeStyle="#586d74";ctx.fillRect(-width/2,-height/2,width,height);ctx.strokeRect(-width/2,-height/2,width,height);ctx.fillStyle="#ef785c";ctx.fillRect(-width/2,-height*.08,width,Math.max(1.5,height*.18));
    }else{
      ctx.fillStyle="#263d48";ctx.strokeStyle="#aab9ad";
      ctx.beginPath();ctx.moveTo(-width/2,-height/2);ctx.lineTo(width/2,-height/2);ctx.lineTo(width*.32,height/2);ctx.lineTo(-width*.32,height/2);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#ef785c";ctx.beginPath();ctx.arc(0,height*.28,Math.max(1.2,width*.14),0,6.28);ctx.fill();
    }
    ctx.restore();
  });
}
function explosion(){const p=Math.min(1,sim.explosionTime/1.8),a=1-Math.max(0,Math.min(1,(sim.explosionTime-2.2)/3.6)),f=cameraFrame();crashSmoke(sim.explosionX,sim.groundImpact?f.horizon-14:sim.explosionY+6,sim.time+2,Math.min(1,p*2.4)*a);gibs(advancedOptions.highPerformance||advancedOptions.persistentGibs?1:a);ctx.save();ctx.globalAlpha=a;if(sim.groundImpact&&p>=1){ctx.fillStyle="rgba(1,9,16,.8)";ctx.beginPath();ctx.ellipse(sim.explosionX,f.horizon+5,56,16,0,0,6.28);ctx.fill();}const g=ctx.createRadialGradient(sim.explosionX,sim.explosionY,2,sim.explosionX,sim.explosionY,24+p*72);g.addColorStop(0,"rgba(255,244,187,.95)");g.addColorStop(.3,"rgba(239,120,92,.8)");g.addColorStop(1,"rgba(239,120,92,0)");ctx.fillStyle=g;ctx.beginPath();ctx.arc(sim.explosionX,sim.explosionY,24+p*72,0,6.28);ctx.fill();sim.particles.forEach(q=>{ctx.globalAlpha=q.alpha*a;ctx.fillStyle=q.color;ctx.beginPath();ctx.arc(q.x,q.y,q.size,0,6.28);ctx.fill();});ctx.restore();}
function planet(w){if(!["cruise","landing","arrived"].includes(sim.phase))return;const d=dest(),x=w*.78,y=92,r=d.radius*(sim.phase==="arrived"?1:.78);ctx.fillStyle=d.color;ctx.beginPath();ctx.arc(x,y,r,0,6.28);ctx.fill();ctx.fillStyle="#dcece2";ctx.font="600 11px DM Sans";ctx.fillText(d.label,x-r,y+r+18);}
function draw(){const w=canvas.clientWidth||840,h=canvas.clientHeight||450,dpr=window.devicePixelRatio||1;if(canvas.width!==Math.floor(w*dpr)){canvas.width=Math.floor(w*dpr);canvas.height=Math.floor(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}const f=cameraFrame();ctx.clearRect(0,0,w,h);sky(w,h,f);speedLines(w,h);planet(w);pad(w,h,f);if(!sim.exploded){const p=rocketPosition();if(sim.launched)smoke(p.x,p.y+65,sim.time);drawRocket(p.x,p.y,sim.launched);}else explosion();ctx.fillStyle="rgba(220,235,224,.82)";ctx.font="600 10px DM Sans";ctx.fillText(devTestMode?"DEV FLIGHT MODEL":"MISSION FLIGHT MODEL",w-178,24);}
function updateFlightControls(){const b=$("#fast-forward");if(!b)return;b.disabled=!sim.launched||sim.exploded||sim.phase==="arrived";const label=b.querySelector(".fast-forward-label");if(label)label.textContent=b.getAttribute("aria-pressed")==="true"?"Fast forward engaged · 3x":"Fast forward";}

function setAdvancedPanel(open){const panel=$("#advanced-options");if(panel)panel.hidden=!open;}
function listen(node,event,handler){if(node)node.addEventListener(event,handler);}
function listenAll(selector,event,handler){$$(selector).forEach(node=>listen(node,event,handler));}
  const advancedClose=$("#advanced-close"),highPerformanceToggle=$("#high-performance-toggle"),persistentGibsToggle=$("#persistent-gibs-toggle");
listen(advancedClose,"click",()=>setAdvancedPanel(false));
listen(highPerformanceToggle,"change",e=>{advancedOptions.highPerformance=e.target.checked;if(e.target.checked)advancedOptions.persistentGibs=true;if(persistentGibsToggle)persistentGibsToggle.checked=advancedOptions.persistentGibs;toast(e.target.checked?"High performance mode on":"High performance mode off");});
listen(persistentGibsToggle,"change",e=>{advancedOptions.persistentGibs=e.target.checked;toast(e.target.checked?"Gibs will persist":"Gibs will fade normally");});
listen(document,"keydown",e=>{if(e.key==="~"||(e.code==="Backquote"&&e.shiftKey)){e.preventDefault();const panel=$("#advanced-options");if(panel)setAdvancedPanel(panel.hidden);}});
$$('.subject-card').forEach(c=>listen(c,"click",()=>openActivity(c.dataset.subject)));
listen($("#continue-button"),"click",()=>$("#subjects")?.scrollIntoView({behavior:"smooth"}));
listen($("#overview-button"),"click",()=>$("#journey")?.scrollIntoView({behavior:"smooth"}));
listen($("#lesson-cta"),"click",()=>revealLab(true,false));
listen($("#modal-close"),"click",closeActivity);
listen(modal,"click",e=>{if(e.target===modal)closeActivity();});
listen(content,"click",e=>{const b=e.target.closest(".activity-option");if(!b)return;$$('.activity-option').forEach(x=>x.classList.remove("selected"));b.classList.add("selected");selectedAnswer=Number(b.dataset.answer);if(next)next.disabled=false;if(feedback)feedback.textContent="Answer selected. Check your reasoning, then submit.";});
listen(next,"click",checkQuestion);
listen($("#sound-toggle"),"click",e=>{soundEnabled=!soundEnabled;e.currentTarget.setAttribute("aria-pressed",String(soundEnabled));toast(soundEnabled?"Mission sounds on":"Sound muted");});
listenAll("[data-color]","click",e=>{$$("[data-color]").forEach(x=>{x.classList.remove("selected");x.setAttribute("aria-pressed","false");});e.currentTarget.classList.add("selected");e.currentTarget.setAttribute("aria-pressed","true");config.hullColor=e.currentTarget.dataset.color;resetSimulation();});
listenAll("[data-fin]","click",e=>{$$("[data-fin]").forEach(x=>x.classList.remove("selected"));e.currentTarget.classList.add("selected");config.fin=e.currentTarget.dataset.fin;resetSimulation();});
listenAll("[data-nose]","click",e=>{$$("[data-nose]").forEach(x=>x.classList.remove("selected"));e.currentTarget.classList.add("selected");config.nose=e.currentTarget.dataset.nose;resetSimulation();});
listenAll("[data-config]","change",e=>{config[e.currentTarget.dataset.config]=e.currentTarget.value;resetSimulation();});
listen($("#mission-target"),"change",e=>{config.destination=e.currentTarget.value;const readout=$("#destination-readout");if(readout)readout.textContent="Target: "+dest().label+" · "+dest().distance;resetSimulation();});
listen($("#engine-select"),"change",e=>{config.engine=e.currentTarget.value;resetSimulation();});
listen($("#payload-range"),"input",e=>{config.payload=Number(e.currentTarget.value);updateBuild();resetSimulation();});
$$("[data-upgrade]").forEach(i=>{const t=i.dataset.upgrade;listen(i.querySelector(".upgrade-buy"),"click",()=>buyUpgrade(t));listen(i.querySelector(".upgrade-refund"),"click",()=>refundUpgrade(t));});
listen($("#launch-button"),"click",launchRocket);
listen($("#reset-flight"),"click",resetSimulation);
listen($("#fast-forward"),"click",e=>{const b=e.currentTarget;b.setAttribute("aria-pressed",String(b.getAttribute("aria-pressed")!=="true"));updateFlightControls();});
listen($("#devtest-button"),"click",()=>{revealLab(true,true);toast("Developer launch test unlocked");});
listen(canvas,"click",e=>{if(!sim.launched||sim.exploded)return;const r=canvas.getBoundingClientRect(),p=rocketPosition();if(Math.hypot(e.clientX-r.left-p.x,e.clientY-r.top-p.y)<58)triggerExplosion(false);});
listen(document,"keydown",e=>{if(e.key==="Escape"&&modal&&!modal.hidden)closeActivity();});
listen(document,"click",e=>{if(e.target.closest("button,a")&&soundEnabled)audio(clickSound);});
listen(window,"resize",draw);
const destinationReadout=$("#destination-readout");if(destinationReadout)destinationReadout.textContent="Target: "+dest().label+" · "+dest().distance;
initAskUI();
initAstronautStories();
updateBuild();updateUpgrades();resetSimulation();

