import type { VisualLabModel } from '../types/visualLab';
import { ILLUSTRATIONS } from './illustrationCatalog';
export const VISUAL_MODELS: Record<string,VisualLabModel> = {
  ...ILLUSTRATIONS,
  'generative-ai': { kind:'interface',lab:'tokens',examples:[
    {title:'Birthday greeting',input:'Write a short, warm message for a friend celebrating a birthday.',output:'Happy birthday! I hope your day is full of good company and things you love.'},
    {title:'Bug report',input:'Write a short, useful message to a teammate investigating a software error.',output:'Check the error log and the steps that reproduce the failure. Then isolate the smallest example that still breaks.'},
  ]},
  rag: { kind:'interface',lab:'retrieval',examples:[
    {title:'Returns policy',input:'What is the return window?',output:'Returns are accepted within 30 days of delivery. Items must be unused and include proof of purchase.'},
    {title:'Delivery policy',input:'How does delivery tracking work?',output:'Delivery tracking is provided after dispatch. The tracking link is included in the dispatch email.'},
    {title:'Support contact',input:'How do I contact support?',output:'Contact support using the help form. Include the order number and a description of the problem.'},
  ]},
  api:{kind:'interface',lab:'api',endpoint:'/forecast',inputLabel:'Location',parameter:'location',examples:[{title:'London fixture',input:'London',output:'{\n  "location": "London",\n  "forecast": "cloudy",\n  "source": "illustrative fixture"\n}'},{title:'Paris fixture',input:'Paris',output:'{\n  "location": "Paris",\n  "forecast": "clear",\n  "source": "illustrative fixture"\n}'}]},
  cache:{kind:'interface',lab:'cache',examples:[{title:'Menu version 1',input:'GET /menu',output:'Today’s menu: tomato soup and bread.'},{title:'Menu version 2',input:'GET /menu',output:'Today’s menu: mushroom soup and salad.'}]},
  'loan-payment':{kind:'loan',principal:100000,annualRate:6,years:20,currency:'USD'},
  inflation:{kind:'inflation',budget:100,annualRate:3,years:10,currency:'USD'},
  budget:{kind:'budget',income:3000,currency:'USD',expenses:[{label:'Housing',amount:1200},{label:'Food',amount:450},{label:'Transport',amount:250},{label:'Bills',amount:200}]},
  probability:{kind:'dice',seed:12345},
};
