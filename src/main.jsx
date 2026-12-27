import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

const colourPageNumbers = new Set([
  2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13,
  18, 19, 20, 23, 24, 26, 27,
  31, 33, 34, 35, 36, 38, 44,
  46, 49, 50, 59,
  62, 66, 69, 72, 73, 74, 75,
  76, 77, 80, 82,
  99, 104,
  107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 119,
])

const originalArtworks = [
  ...Array.from({ length: 13 }, (_, index) => ({
    id: `a-${index + 1}`,
    src: `/artwork/collection-a/${String(index + 1).padStart(3, '0')}.jpg`,
    title: `Portrait study ${String(index + 1).padStart(2, '0')}`,
    collection: 'Portrait studies',
  })),
  ...Array.from({ length: 106 }, (_, index) => ({
    id: `b-${index + 1}`,
    src: `/artwork/collection-b/${String(index + 1).padStart(3, '0')}.jpg`,
    title: `Sketchbook study ${String(index + 1).padStart(2, '0')}`,
    collection: 'Sketchbook',
  })),
]

const mediumCounts = { 'Pencil shading': 0, 'Colour works': 0 }
const artworks = originalArtworks.map((art, index) => {
  const medium = colourPageNumbers.has(index + 1) ? 'Colour works' : 'Pencil shading'
  mediumCounts[medium] += 1
  return { ...art, medium, title: `${medium === 'Pencil shading' ? 'Pencil study' : 'Colour study'} ${String(mediumCounts[medium]).padStart(2, '0')}` }
})

const education = [
  { degree: 'M.A. · Drawing & Painting', school: 'Lucknow University', period: '2024–2025', result: '86%' },
  { degree: 'B.A.', school: 'C.S.J.M. University, Kanpur', period: '2021–2023', result: '73%' },
  { degree: 'Intermediate', school: 'UP Board', period: '2018–2020', result: '75%' },
  { degree: 'High School', school: 'UP Board', period: '2017–2018', result: '78%' },
]

const skills = ['Drawing & painting', 'Charcoal', 'Graphite pencil', 'Oil colour', 'Realistic drawing', 'Teamwork', 'Time management']

function Arrow({ right = false }) {
  return <span aria-hidden="true" className="arrow">{right ? '↗' : '↓'}</span>
}

function App() {
  const [filter, setFilter] = useState('All work')
  const [showAll, setShowAll] = useState(false)
  const [selected, setSelected] = useState(null)
  const [reelIndex, setReelIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [exporting, setExporting] = useState(false)
  const shown = artworks.filter((art) => filter === 'All work' || art.medium === filter)
  const visible = showAll ? shown : shown.slice(0, 24)
  const reelArt = [artworks[0], artworks[14], artworks[3], artworks[22], artworks[7]]

  useEffect(() => {
    if (!playing) return undefined
    const timer = window.setInterval(() => setReelIndex((current) => (current + 1) % reelArt.length), 4300)
    return () => window.clearInterval(timer)
  }, [playing, reelArt.length])

  useEffect(() => {
    if (!selected) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setSelected(null)
      if (event.key === 'ArrowRight') setSelected((current) => artworks[(artworks.findIndex((art) => art.id === current.id) + 1) % artworks.length])
      if (event.key === 'ArrowLeft') setSelected((current) => artworks[(artworks.findIndex((art) => art.id === current.id) - 1 + artworks.length) % artworks.length])
    }
    window.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [selected])

  const nextReel = () => setReelIndex((current) => (current + 1) % reelArt.length)
  const downloadReel = async () => {
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return
    setExporting(true)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = 1280
      canvas.height = 720
      const context = canvas.getContext('2d')
      const images = await Promise.all(reelArt.map((art) => new Promise((resolve, reject) => {
        const image = new Image()
        image.onload = () => resolve(image)
        image.onerror = reject
        image.src = art.src
      })))
      const stream = canvas.captureStream(24)
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm'
      const recorder = new MediaRecorder(stream, { mimeType })
      const chunks = []
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data) }
      const finished = new Promise((resolve) => { recorder.onstop = resolve })
      recorder.start()
      const started = performance.now()
      const frame = (now) => {
        const elapsed = now - started
        const index = Math.min(images.length - 1, Math.floor(elapsed / 2600))
        const image = images[index]
        context.fillStyle = '#eae6de'
        context.fillRect(0, 0, canvas.width, canvas.height)
        const scale = Math.min(1080 / image.width, 600 / image.height)
        const width = image.width * scale
        const height = image.height * scale
        context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height)
        if (elapsed < images.length * 2600) requestAnimationFrame(frame)
        else recorder.stop()
      }
      requestAnimationFrame(frame)
      await finished
      stream.getTracks().forEach((track) => track.stop())
      const url = URL.createObjectURL(new Blob(chunks, { type: mimeType }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'sushma-gupta-art-reel.webm'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      console.error('Could not export the art reel:', error)
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <header className="topbar">
        <a className="wordmark" href="#home" aria-label="Sushma Gupta home">SG<span>.</span></a>
        <nav aria-label="Main navigation">
          <a href="#work">Selected work</a>
          <a href="#reel">Art reel</a>
          <a href="#about">Profile</a>
        </nav>
        <a className="resume-link" href="/resume.html" target="_blank" rel="noreferrer">Resume <Arrow right /></a>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-inner page-wrap">
            <div className="hero-copy">
              <p className="hero-kicker"><span className="pulse-dot" /> Artist &amp; art educator <span className="kicker-divider">/</span> Drawing &amp; Painting</p>
              <h1>Sushma<br /><em>Gupta.</em></h1>
              <p className="hero-summary">I draw, paint, and teach — finding stories in faces, forms, and the little details around us.</p>
              <div className="hero-actions"><a className="hero-cta" href="#work">Explore my work <Arrow right /></a><a className="hero-secondary" href="#about">Get to know me <span>↓</span></a></div>
              <span className="hero-note">A practice shaped by observation &amp; imagination</span>
            </div>
            <div className="hero-visual" aria-label="Floating cards featuring Sushma’s original drawings">
              <span className="card-spark spark-one" aria-hidden="true">✳</span><span className="card-spark spark-two" aria-hidden="true">✦</span>
              <div className="preview-group preview-pencil"><div className="preview-heading"><span>01</span><b>Charcoal portraits</b></div><button className="mini-art-card preview-back" onClick={() => setSelected(artworks[14])} aria-label="Open pencil shading portrait"><span className="mini-card-image"><img src={artworks[14].src} alt="" /></span><span className="mini-card-caption"><small>GRAPHITE · PORTRAIT</small><b>Study no. 15</b></span></button><button className="mini-art-card preview-front" onClick={() => setSelected(artworks[0])} aria-label="Open charcoal portrait"><span className="mini-card-image"><img src={artworks[0].src} alt="" /></span><span className="mini-card-caption"><small>CHARCOAL · PORTRAIT</small><b>Light &amp; line</b></span></button></div>
              <div className="preview-group preview-colour"><div className="preview-heading"><span>02</span><b>Colour portraits</b></div><button className="mini-art-card preview-back" onClick={() => setSelected(artworks[23])} aria-label="Open colour portrait study"><span className="mini-card-image"><img src={artworks[23].src} alt="" /></span><span className="mini-card-caption"><small>COLOUR · PORTRAIT</small><b>Colour study</b></span></button><button className="mini-art-card preview-front" onClick={() => setSelected(artworks[25])} aria-label="Open painted portrait"><span className="mini-card-image"><img src={artworks[25].src} alt="" /></span><span className="mini-card-caption"><small>PAINTING · PORTRAIT</small><b>Colour &amp; form</b></span></button></div>
            </div>
          </div>
        </section>

        <section className="work-section page-wrap" id="work">
          <div className="section-heading">
            <div><p className="eyebrow">Two sides of the sketchbook</p><h2>Shading &amp; colour<span>.</span></h2></div>
            <p className="section-note">Browse pencil shading and colourful paintings in separate collections. Every artwork stays in its original form.</p>
          </div>
          <div className="gallery-toolbar">
            <div className="filters" role="group" aria-label="Filter artwork">
              {['All work', 'Pencil shading', 'Colour works'].map((name) => (
                <button key={name} className={filter === name ? `filter active ${name === 'Colour works' ? 'colour-filter' : ''}` : `filter ${name === 'Colour works' ? 'colour-filter' : ''}`} onClick={() => { setFilter(name); setShowAll(false) }}>{name === 'All work' ? `${name} · ${artworks.length}` : `${name} · ${mediumCounts[name]}`}</button>
              ))}
            </div>
            <span className="work-count">{shown.length} drawings</span>
          </div>
          <div className="art-grid">
            {visible.map((art, index) => (
              <button className={`art-card card-${index % 6}`} key={art.id} onClick={() => setSelected(art)} aria-label={`Open ${art.title}`}>
                <span className="card-image"><img src={art.src} alt={art.title} loading="lazy" /></span>
                <span className="card-meta"><span>{art.title}</span><span>{String(artworks.indexOf(art) + 1).padStart(2, '0')}</span></span>
              </button>
            ))}
          </div>
          {shown.length > 24 && <button className="load-more" onClick={() => setShowAll(!showAll)}>{showAll ? 'Show less' : 'View all drawings'} <span>{showAll ? '↑' : '↓'}</span></button>}
          <div className="source-pdfs"><span>Original artwork PDFs</span><a href="/portrait-studies-original.pdf" download>Portrait studies ↗</a><a href="/sketchbook-original.pdf" download>Sketchbook ↗</a></div>
        </section>

        <section className="reel-section" id="reel">
          <div className="page-wrap reel-layout">
            <div className="reel-intro"><p className="eyebrow">A closer look</p><h2>The art<br /><em>in motion.</em></h2><p>A quiet, moving look through a few pages of the sketchbook.</p><div className="reel-controls"><button onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause art reel' : 'Play art reel'}>{playing ? 'Ⅱ' : '▶'} <span>{playing ? 'Pause' : 'Play'}</span></button><button onClick={nextReel} aria-label="Next artwork">Next <span>↗</span></button></div><button className="video-download" onClick={downloadReel} disabled={exporting}>{exporting ? 'Creating video…' : 'Download video'} <span>↓</span></button></div>
            <div className="reel-stage" aria-label="Animated artwork reel">
              {reelArt.map((art, index) => <img key={art.id} className={index === reelIndex ? 'reel-image current' : 'reel-image'} src={art.src} alt={art.title} />)}
              <span className="reel-counter">{String(reelIndex + 1).padStart(2, '0')} <i>/</i> {String(reelArt.length).padStart(2, '0')}</span>
              <span className="reel-label">Sketchbook excerpts · Sushma Gupta</span>
            </div>
          </div>
        </section>

        <section className="profile-section" id="about">
          <div className="page-wrap">
            <div className="profile-heading"><div><p className="eyebrow">A little about my practice</p><h2>Artist, teacher,<br /><em>always learning.</em></h2></div><p className="profile-intro">I’m Sushma Gupta, a Drawing &amp; Painting artist and educator. I enjoy learning through observation and sharing the joy of art with others.</p></div>
            <div className="career-card"><div className="career-icon" aria-hidden="true">✳</div><div><p className="career-label">Currently</p><h3>Assistant Professor <span>· Drawing &amp; Painting</span></h3><p>Satyawati Patel P.G. College</p></div><span className="career-date">Jul 2025 — Present</span></div>
            <div className="resume-columns">
              <div className="education-block"><div className="mini-heading"><span>01</span><h3>Education</h3></div><div className="education-list">{education.map((item) => <article className="education-row" key={item.degree}><span className="education-period">{item.period}</span><div><h4>{item.degree}</h4><p>{item.school}</p></div><strong>{item.result}</strong></article>)}</div></div>
              <div className="skills-block"><div className="mini-heading"><span>02</span><h3>Tools &amp; strengths</h3></div><div className="skill-pills">{skills.map((skill) => <span key={skill}>{skill}</span>)}</div><div className="qualifications"><p className="qual-label">Additional qualifications</p><p>IGD Bombay <span>·</span> CCC, NIELIT</p></div><a className="resume-download" href="/resume.html" target="_blank" rel="noreferrer">Read the public resume <Arrow right /></a></div>
            </div>
          </div>
        </section>

        <section className="recognition-section page-wrap">
          <div className="recognition-heading"><p className="eyebrow">Selected milestones</p><h2>Art out in the <em>world.</em></h2></div>
          <div className="milestone-grid">
            <article className="milestone featured-achievement"><button className="achievement-photo" onClick={() => setSelected(artworks[5])} aria-label="View the exhibition presentation photo"><img src={artworks[5].src} alt="Sushma presenting her sold portrait to the Gola MLA at an exhibition" /></button><div className="achievement-copy"><span className="milestone-index">FEATURED MOMENT / GOLA EXHIBITION</span><h3>A portrait presented with pride.</h3><p>After her portrait sold at the exhibition, Sushma presented it to the Gola MLA. A special moment celebrating her work and its place in the community.</p><span className="milestone-date">Exhibition · June 2025</span></div></article>
            <article className="milestone"><span className="milestone-index">01 / EXHIBITION</span><h3>Group-21 exhibition</h3><p>Participated in an exhibition at Guru Harikishan P.G. College.</p><span className="milestone-date">23 April 2026</span></article>
            <article className="milestone"><span className="milestone-index">02 / PAINTING</span><h3>Lord Shiva</h3><p>Painting noted in the resume as sold at an exhibition.</p><span className="milestone-date">June 2025</span></article>
            <article className="milestone milestone-feature"><span className="milestone-index">03 / ON THE EASEL</span><h3>Studies in colour</h3><p>Oil colour paintings and themes from Nari Shakti Vandan to Jeevan Yatra.</p><span className="milestone-date">2024 — 2026</span></article>
          </div>
        </section>

        <section className="contact-band"><div className="contact-strip page-wrap"><div><p>For opportunities &amp; collaborations</p><h2>Let’s make something <em>meaningful.</em></h2></div><div className="contact-actions"><a href="/resume.html">View public resume <Arrow right /></a></div></div></section>
      </main>
      <footer className="footer"><a className="wordmark" href="#home">SG<span>.</span></a><span>© {new Date().getFullYear()} Sushma Gupta</span><span>Made with care, and a pencil.</span></footer>

      {selected && <div className="lightbox" role="dialog" aria-modal="true" aria-label={selected.title} onClick={() => setSelected(null)}>
        <button className="lightbox-close" onClick={() => setSelected(null)} aria-label="Close artwork">×</button>
        <button className="lightbox-prev" onClick={(event) => { event.stopPropagation(); setSelected(artworks[(artworks.findIndex((art) => art.id === selected.id) - 1 + artworks.length) % artworks.length]) }} aria-label="Previous artwork">←</button>
        <figure onClick={(event) => event.stopPropagation()}><img src={selected.src} alt={selected.title} /><figcaption><span>{selected.title}</span><span>Use ← → to browse · Esc to close</span></figcaption></figure>
        <button className="lightbox-next" onClick={(event) => { event.stopPropagation(); setSelected(artworks[(artworks.findIndex((art) => art.id === selected.id) + 1) % artworks.length]) }} aria-label="Next artwork">→</button>
      </div>}
    </>
  )
}

createRoot(document.getElementById('root')).render(<App />)
