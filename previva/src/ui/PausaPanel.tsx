import clip0 from '../art/pausas/0.mp3'
import clip1 from '../art/pausas/1.mp3'
import clip2 from '../art/pausas/2.mp3'
import clip3 from '../art/pausas/3.mp3'
import clip4 from '../art/pausas/4.mp3'
import clip5 from '../art/pausas/5.mp3'
import clip6 from '../art/pausas/6.mp3'
import { useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Human, type HumanLook } from '../scene/Human'
import { useGame } from '../game/store'
import { world } from '../game/world'
import { ALL_CITIES } from '../game/content/capitals'
import { cuidado, ejercicios, insignia, pauta, premio, ronda, segundos } from '../game/pausas'
import { currentCity } from './BaqUI'
import { Modal, closePanel } from './common'
import './pausa.css'

const laura: HumanLook = { body:'f', hairStyle:'recogido', skin:'#b47650', shirt:'#007662', pants:'#143448', outfit:'casual' }
const mateo: HumanLook = { body:'m', hairStyle:'rizado', skin:'#865137', shirt:'#df6332', pants:'#203954', outfit:'casual' }
const intro = '¡Hola! Soy Laura. ¿Hacemos una pausa juntos? ' + pauta + ' ' + cuidado
const pregunta = '¡Muy bien! Ahora, una pregunta. Según la guía de esta misión, ¿cada cuánto conviene hacer una pausa activa durante el trabajo?'

const final = '¡Lo lograste! Gracias por compartir esta pausa con nosotros. '+pauta
const clips = new Map([
  [intro,clip0], [pregunta,clip4], [pauta,clip5], [final,clip6],
  ...ejercicios.map((m,i):[string,string]=>[m.titulo+'. '+m.voz,[clip1,clip2,clip3][i]])
])

export function PausaAcceso() {
  const done = useGame(s => s.badges.includes(insignia))
  if (world.drive.inCar) return null
  return <div className="pa-link">
    <div><b>Centro de pausas activas</b><small>{done ? '✓ Misión completada' : 'Misión de bienestar · 60 XP'}</small></div>
    <button className="btn primary" onClick={()=>useGame.getState().openPanel('pausas')}>{done?'Volver a practicar':'Iniciar misión'}</button>
  </div>
}

function Sala({clock}:{clock:{current:number}}) {
  return <div className="pa-room" aria-label="Laura y Mateo demuestran el ejercicio en 3D">
    <Canvas dpr={[1,1.5]} camera={{position:[0,0,4.5],fov:29}} gl={{alpha:true,antialias:true}}>
      <hemisphereLight intensity={2.1} color="#fff9ed" groundColor="#c0dee3"/>
      <directionalLight position={[3,5,4]} intensity={2.4}/>
      <directionalLight position={[-2,3,-2]} intensity={2} color="#c8fcee"/>
      <group position={[0,0.04,0]}>
        {([laura,mateo]).map((look,i)=><group key={i} position={[i?0.7:-0.7,-0.91,0]} rotation={[0,i?-0.72:0.25,0]}>
          <mesh rotation={[-Math.PI/2,0,0]} scale={[0.51,0.66,1]}><circleGeometry args={[1,48]}/><meshBasicMaterial color={i?'#ffb78a':'#64d6bb'}/></mesh>
          <Human faceDetail look={look} exercise={clock} seed={i}/>
        </group>)}
      </group>
    </Canvas>
    <div><span>Laura</span><span>Mateo</span></div>
  </div>
}

export function PausaPanel() {
  const [phase,setPhase] = useState<'intro'|'play'|'quiz'|'done'>('intro')
  const [active,run] = useState(false)
  const [duration,setDuration] = useState(ronda)
  const clock = useRef(0)
  const [elapsed,setElapsed] = useState(0)
  const [hint,setHint] = useState(false)
  const [audio,setAudio] = useState(useGame.getState().settings.sound)
  const [error,setError] = useState(false)
  const [earned,setEarned] = useState(false)
  const city = ALL_CITIES.find(c=>c.id===currentCity())?.name
  const step = Math.floor(elapsed / segundos) % ejercicios.length
  const move = ejercicios[step]
  const message = phase==='intro' ? intro : phase==='quiz' ? pregunta : phase==='done' ? final : move.titulo+'. '+move.voz
  const speech = useRef<SpeechSynthesisUtterance | null>(null)
  const player = useRef<HTMLAudioElement | null>(null)
  const request = useRef(0)
  const pausedAt = useRef<string | null>(null)

  function stop(pause = false) {
    request.current++
    const sound = player.current
    pausedAt.current = pause && sound && !sound.error && !speech.current ? sound.src : null
    sound?.pause()
    if (speech.current) {
      speech.current = null
      window.speechSynthesis?.cancel()
    }
  }

  function fallback(text: string, id: number) {
    if (id !== request.current) return
    try {
      const synth = window.speechSynthesis
      const voices = synth.getVoices().filter(v => /^es([-_]|$)/i.test(v.lang))
      const voice = voices.find(v => /natural|neural|premium|enhanced/i.test(v.name))
        ?? voices.find(v => /^es[-_]CO$/i.test(v.lang)) ?? voices[0]
      const line = new SpeechSynthesisUtterance(text)
      if (voice) line.voice = voice
      line.lang = voice?.lang ?? 'es-CO'
      line.rate = 0.95
      speech.current = line
      line.onerror = () => { if (id === request.current) setError(true) }
      synth.speak(line)
    } catch { setError(true) }
  }

  // Reutilizar el reproductor que el usuario inició con un toque en el celular.
  function speak(text: string, resume = false) {
    const previous = pausedAt.current
    stop()
    setError(false)
    const id = request.current
    const url = clips.get(text)
    if (!url) return fallback(text, id)
    try {
      const sound = player.current ??= new Audio()
      if (resume && previous === new URL(url, document.baseURI).href) {
        if (sound.ended) return
      } else {
        sound.src = url
      }
      sound.play().catch(() => fallback(text, id))
    } catch { fallback(text, id) }
  }
  useEffect(()=> {
    const hide=()=>{ if(document.hidden){ run(false); stop(true) } }
    document.addEventListener('visibilitychange',hide)
    return ()=>{ stop(); document.removeEventListener('visibilitychange',hide) }
  },[])
  useEffect(()=>{
    if(!active) return
    let last=performance.now()
    const timer=setInterval(()=>{
      const now=performance.now()
      const before=Math.floor(clock.current/segundos)
      clock.current=Math.min(duration,clock.current+(now-last)/1000)
      last=now
      setElapsed(Math.floor(clock.current))
      const index=Math.floor(clock.current/segundos)
      if(clock.current>=duration){
        clearInterval(timer)
        run(false); setPhase('quiz'); stop()
        if(audio) speak(pregunta)
      } else if(index!==before && audio){
        const next=ejercicios[index%ejercicios.length]
        speak(next.titulo+'. '+next.voz)
      }
    },40)
    return ()=>clearInterval(timer)
  },[active,duration,audio])
  function start(length:number){
    stop(); clock.current=0; setElapsed(0); setDuration(length); setPhase('play'); run(true)
    if(audio) speak(ejercicios[0].titulo+'. '+ejercicios[0].voz)
  }
  function answer(ok:boolean) {
    stop()
    if(!ok){setHint(true); if(audio) speak(pauta); return}
    const {badges,xp}=useGame.getState()
    setEarned(!badges.includes(insignia))
    useGame.setState(premio(badges,xp))
    setHint(false); setPhase('done')
    if(audio) speak(final)
  }
  return <Modal title="Centro de pausas activas" wide onClose={closePanel} className="pa-panel">
    <div className="pa-grid">
      <Sala clock={clock}/>
      <section>
        <strong>{city} · Bienestar laboral</strong>
        {phase==='intro' && <>
          <h3>Muévete con Laura y Mateo</h3>
          <p>{pauta}</p><p>{cuidado}</p>
          <div className="pa-actions"><button className="btn primary" onClick={()=>start(ronda)}>Práctica · 1 min</button>
          <button className="btn" onClick={()=>start(5*ronda)}>Rutina · 5 min</button></div>
        </>}
        {phase==='play' && <>
          <h3>{step+1}. {move.titulo}</h3>
          <div className="pa-time">Ronda {1+Math.floor(elapsed/ronda)} de {duration/ronda} · {segundos-elapsed%segundos} s</div>
          <progress max={duration} value={elapsed} aria-label="Avance de la rutina"/>
          <p aria-live="polite">{move.voz}</p>
          <button className="btn primary" onClick={()=>{if(active) stop(true); else if(audio) speak(message,true); run(!active)}}>{active?'Pausar':'Continuar'}</button>
        </>}
        {phase==='quiz' && <>
          <h3>Reto final</h3><p>{pregunta}</p>
          <div className="pa-actions">{['Solo al final del día','Cada dos horas','Solo cuando haya dolor'].map((v,i)=><button key={v} className="btn" onClick={()=>answer(i===1)}>{v}</button>)}</div>
          {hint && <p role="alert">Inténtalo de nuevo. {pauta}</p>}
        </>}
        {phase==='done' && <>
          <h3>¡Misión cumplida!</h3><b>{insignia}{earned?' · +60 XP':' · ✓'}</b>
          <p>{pauta}</p>
          <div className="pa-actions"><button className="btn primary" onClick={closePanel}>Volver al juego</button>
          <button className="btn" onClick={()=>{stop();clock.current=0;setElapsed(0);setPhase('intro')}}>Repetir</button></div>
        </>}
        <div className="pa-sound">
          <button className="btn" aria-pressed={audio} onClick={()=>{stop(); if(!audio) speak(message); setAudio(!audio)}}>{audio?'Silenciar voz':'Activar voz'}</button>
          {audio && <button className="btn" onClick={()=>speak(message)}>{phase==='intro'?'Escuchar guía':'Repetir audio'}</button>}
        </div>
        {audio && error && <small role="status">Voz no disponible. Activa una voz en español en tu dispositivo o sigue el texto.</small>}
      </section>
    </div>
  </Modal>
}
