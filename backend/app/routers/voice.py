from fastapi import APIRouter, Query, Response, status
import edge_tts
import logging

router = APIRouter(prefix="/api/voice", tags=["voice"])

VOICES = ["es-DO-EmilioNeural", "es-MX-DaliaNeural", "es-ES-AlvaroNeural"]

@router.get("/synthesize")
async def synthesize_voice(
    text: str = Query(..., description="Texto a sintetizar"),
):
    """
    Sintetiza texto a voz usando Edge TTS (Cloud) y devuelve el audio en mp3.
    """
    if not text.strip():
        return Response(status_code=status.HTTP_204_NO_CONTENT)

    for voice in VOICES:
        try:
            communicate = edge_tts.Communicate(text, voice)
            audio_data = bytearray()
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    audio_data.extend(chunk["data"])
            
            if len(audio_data) > 0:
                return Response(content=bytes(audio_data), media_type="audio/mpeg")
        except Exception as e:
            logging.warning(f"[Voice] Error con voz {voice}: {e}")
            continue

    return Response(status_code=status.HTTP_204_NO_CONTENT)
