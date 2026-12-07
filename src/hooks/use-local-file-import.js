'use client'

import {useRef,useState} from 'react'

/** Validate and commit only the current local file read. No upload is performed. */
export function useLocalFileImport() {
  const sequence = useRef(0)
  const [reading,setReading] = useState(false)

  function cancel() {
    sequence.current++
    setReading(false)
  }

  async function load(file,{maxBytes,tooLarge,parse,onSuccess,onError}) {
    const attempt=++sequence.current
    setReading(true)
    try {
      if (file.size>maxBytes) throw new Error(tooLarge)
      const text=await file.text()
      if(attempt!==sequence.current) return
      const result=parse(text)
      onSuccess(result)
    } catch(error) {
      if(attempt===sequence.current) onError(error instanceof Error ? error.message : 'Could not open the file.')
    } finally {
      if(attempt===sequence.current) setReading(false)
    }
  }

  return {load,cancel,reading}
}
