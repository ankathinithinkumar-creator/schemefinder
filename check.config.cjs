const baseURL='http://127.0.0.1:4298'
module.exports={
  webServer:{command:'node server.cjs',url:baseURL,env:{PORT:'4298'}},
  use:{baseURL,channel:'chrome'},
  projects:[{name:'desktop',use:{viewport:{width:1440,height:900}}},
            {name:'phone',use:{viewport:{width:375,height:812},isMobile:true,hasTouch:true}}]
}

