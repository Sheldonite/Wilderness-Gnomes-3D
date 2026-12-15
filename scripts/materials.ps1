$ErrorActionPreference='Stop'
$headers = @{'User-Agent'='WildernessGnomes3D personal game (Codex)'}
foreach($id in 'forest_floor','leafy_grass','bark_brown_02','tree_small_02','fern_02','grass_medium_02','rock_moss_set_01','flower_gazania','forest_ground_04') {
 $f=Invoke-RestMethod "https://api.polyhaven.com/files/$id" -Headers $headers
 $keys = @('Diffuse','nor_gl')
 if ($id -eq 'tree_small_02') { $keys=@('leaves_alpha','leaves_diff') }
 if ($id -in 'fern_02','grass_medium_02','flower_gazania','rock_moss_set_01') {
  $keys=@('Diffuse')
  if($f.Alpha){ $keys+='Alpha' } else {$keys+='nor_gl'}
  $g=$f.gltf.'1k'.gltf
  Invoke-WebRequest $g.url -OutFile "artifacts/$id.gltf" -Headers $headers
  Invoke-WebRequest $g.include."$id.bin".url -OutFile "artifacts/$id.bin" -Headers $headers
 }
 foreach ($key in $keys){
  $url=$f.$key.'1k'.jpg.url
  if(!$url){ $url=$f.$key.'1k'.png.url }
  Write-Output $url
  Invoke-WebRequest $url -OutFile "public/forest/${id}_$key.jpg" -Headers $headers
 }
}
