const fs=require('node:fs')
const {chromium}=require('playwright')

;(async()=>{
  const browser=await chromium.launch({headless:true,channel:'chrome'})
  const page=await browser.newPage()
  const bytes=await page.evaluate(async()=>{
    const canvas=document.createElement('canvas')
    canvas.width=1280
    canvas.height=720
    const context=canvas.getContext('2d')
    const slides=[
      ['Scheme Finder','A simple guide to selected Indian schemes'],
      ['1. Browse the catalogue','The Node server reads local SQLite data'],
      ['2. Search and filter','The browser matches words and filters'],
      ['3. Review official details','Open a card and follow the official link'],
      ['4. Stay private','No account. Searches stay in your browser']
    ]
    const draw=(time)=>{
      const slide=Math.min(slides.length-1,Math.floor(time/3000))
      const [title,detail]=slides[slide]
      const gradient=context.createLinearGradient(0,0,1280,720)
      gradient.addColorStop(0,'#072f37')
      gradient.addColorStop(1,'#10564c')
      context.fillStyle=gradient
      context.fillRect(0,0,1280,720)
      context.fillStyle='#ffda87'
      context.beginPath()
      context.arc(1100,120,160,0,Math.PI*2)
      context.fill()
      context.fillStyle='#ffffff'
      context.font='700 58px Segoe UI'
      context.fillText(title,90,260)
      context.fillStyle='#d5eee5'
      context.font='34px Segoe UI'
      context.fillText(detail,90,340)
      context.fillStyle='#69bda2'
      context.fillRect(90,430,1100,10)
      context.fillStyle='#ffda87'
      context.fillRect(90,430,1100*(time%3000)/3000,10)
      context.fillStyle='#ffffff'
      context.font='26px Segoe UI'
      context.fillText(`Step ${slide+1} of ${slides.length}`,90,620)
    }
    const stream=canvas.captureStream(30)
    const mime=MediaRecorder.isTypeSupported('video/webm;codecs=vp9')?'video/webm;codecs=vp9':'video/webm'
    const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1600000})
    const chunks=[]
    recorder.ondataavailable=e=>e.data.size&&chunks.push(e.data)
    const stopped=new Promise(resolve=>recorder.onstop=resolve)
    recorder.start(1000)
    const started=performance.now()
    let frame
    const animate=now=>{
      draw(now-started)
      frame=requestAnimationFrame(animate)
    }
    frame=requestAnimationFrame(animate)
    await new Promise(resolve=>setTimeout(resolve,15000))
    cancelAnimationFrame(frame)
    recorder.stop()
    await stopped
    stream.getTracks().forEach(track=>track.stop())
    const blob=new Blob(chunks,{type:mime})
    return Array.from(new Uint8Array(await blob.arrayBuffer()))
  })
  fs.writeFileSync('how-it-works.webm',Buffer.from(bytes))
  await browser.close()
  console.log(`Created how-it-works.webm (${bytes.length} bytes)`)
})().catch(error=>{
  console.error(error)
  process.exitCode=1
})
