param(
    [string]$Project,
    [string]$Blend,
    [string]$Blender = 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe',
    [string]$Editor = 'C:/Program Files/Epic Games/UE_5.8/Engine/Binaries/Win64/UnrealEditor-Cmd.exe'
)
$ErrorActionPreference = 'Stop'
if (!$Project) { $Project = Join-Path $PSScriptRoot '../../../FantasyRPG.uproject' }
if (!$Blend) {
    $Blend = Join-Path $PSScriptRoot '../../art-source/wildwood/Wildwood.blend'
    if (!(Test-Path -LiteralPath $Blend -PathType Leaf)) {
        $Blend = Join-Path $PSScriptRoot '../../../Review-game/art-source/wildwood/Wildwood.blend'
    }
}
$Project = (Resolve-Path -LiteralPath $Project).Path
$Blend = (Resolve-Path -LiteralPath $Blend).Path
$Blender = (Resolve-Path -LiteralPath $Blender).Path
$Editor = (Resolve-Path -LiteralPath $Editor).Path
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$out = Join-Path $root 'work/map-factory/wildwood-unreal'
$prepare = Join-Path $PSScriptRoot 'export-wildwood-terrain.py'
& $Blender --factory-startup --background $Blend --python-exit-code 1 --python $prepare -- $out
if ($LASTEXITCODE -ne 0) { throw 'Wildwood source geometry export failed' }
$script = (Join-Path $PSScriptRoot 'render-wildwood.py').Replace('\', '/')
$log = Join-Path $out 'unreal.log'
$image = Join-Path $out 'Wildwood-Unreal.png'
$arguments = @(
    '"' + $Project + '"'
    '/Engine/Maps/Templates/Template_Default'
    '-ExecutePythonScript="' + $script + '"'
    '-EnablePlugins=PythonScriptPlugin,EditorScriptingUtilities'
    '-RenderOffscreen'
    '-unattended'
    '-nosplash'
    '-abslog="' + $log + '"'
)
$start = [DateTime]::UtcNow
$process = Start-Process -FilePath $Editor -ArgumentList $arguments -WindowStyle Hidden -Wait -PassThru
if ($process.ExitCode -ne 0 -or !(Test-Path -LiteralPath $image -PathType Leaf) -or
    (Get-Item -LiteralPath $image).LastWriteTimeUtc -lt $start) {
    throw "Unreal did not produce a fresh Wildwood frame. See $log"
}
Write-Output $image
