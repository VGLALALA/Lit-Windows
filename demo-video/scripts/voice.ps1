# Generates the voiceover offline with Windows' built-in text-to-speech (no external service).
# One WAV per line in public/vo/, named <scene>-<n>.wav. Run from demo-video/: npm run voice
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Speech
$root = Split-Path -Parent $PSScriptRoot
$script = Get-Content (Join-Path $PSScriptRoot "script.json") -Raw | ConvertFrom-Json
$out = Join-Path $root "public\vo"
New-Item -ItemType Directory -Force $out | Out-Null

$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.SelectVoice($script.voice)
$synth.Rate = [int]$script.rate
$format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(44100, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)

foreach ($scene in $script.scenes) {
  $i = 0
  foreach ($line in $scene.lines) {
    $file = Join-Path $out ("{0}-{1}.wav" -f $scene.id, $i)
    $synth.SetOutputToWaveFile($file, $format)
    $synth.Speak($line)
    $synth.SetOutputToNull()
    $i++
  }
}
$synth.Dispose()
Write-Output "Voiceover written to $out"
