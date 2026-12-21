import {TilesRenderer} from '3d-tiles-renderer/three'
import {GoogleCloudAuthPlugin} from '3d-tiles-renderer/core/plugins'
export function stream(apiToken){
 const tiles=new TilesRenderer()
 tiles.registerPlugin(new GoogleCloudAuthPlugin({apiToken,autoRefreshToken:true}))
 return tiles
}
