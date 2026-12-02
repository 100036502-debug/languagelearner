export const stories={
 cafe:{title:'A café in Madrid',intro:'A tiny café smells like warm bread. The barista smiles at you.',start:'hello',scenes:{
  hello:{avatar:'👩🏽‍🍳',npc:'Lucía',text:'¡Buenos días! ¿Qué quieres tomar?',translation:'Good morning! What would you like to drink?',question:'Order a coffee or a tea.',choices:[['Quiero café, por favor.','coffee',true],['Quiero té, por favor.','tea',true],['¿Dónde está el banco?','mixed',false]]},
  mixed:{avatar:'👩🏽‍🍳',npc:'Lucía',text:'El banco está al lado. ¿Un café antes de salir?',translation:'The bank is next door. A coffee before you go?',question:'Accept her offer, or say goodbye and leave.',choices:[['Sí, por favor.','coffee',true],['Hasta luego.','road',true],['Buenas noches.','road',false]]},
  coffee:{avatar:'👩🏽‍🍳',npc:'Lucía',text:'Aquí tienes tu café. ¿Con leche?',translation:'Here’s your coffee. With milk?',question:'Tell Lucía how you’d like the coffee.',choices:[['Con leche, por favor.','milk',true],['Sin leche, gracias.','black',true],['Gira a la derecha.','black',false]]},
  tea:{avatar:'👩🏽‍🍳',npc:'Lucía',text:'Tenemos té verde. ¿Para aquí o para llevar?',translation:'We have green tea. For here or to go?',question:'Choose where you’ll enjoy your tea.',choices:[['Para aquí.','garden',true],['Para llevar.','road',true],['Me llamo Ana.','road',false]]},
  milk:{ending:'The perfect café con leche',text:'Lucía draws a leaf in the foam and waves as you find a sunny seat. ¡Buen día!'},
  black:{ending:'A bold little coffee',text:'You sip your coffee by the window and watch Madrid wake up. ¡Hasta mañana!'},
  road:{ending:'On to the next adventure',text:'You step into the sunshine and unfold Pip’s map. The rest of Madrid is waiting.'},
  garden:{ending:'Tea in the courtyard',text:'Lucía brings your tea to a tiny garden full of orange trees. ¡Qué buena idea!'}
 }},
 town:{title:'Lost in the old town',intro:'Narrow streets twist past colorful buildings. Pip’s map is upside down again.',start:'hello',scenes:{
  hello:{avatar:'🧑🏽‍🎨',npc:'Mateo',text:'Hola, turista. ¿Buscas algo?',translation:'Hello, traveler. Are you looking for something?',question:'Ask where to find the museum or the park.',choices:[['¿Dónde está el museo?','museum',true],['¿Dónde está el parque?','park',true],['La cuenta, por favor.','cafe',false]]},
  museum:{avatar:'🧑🏽‍🎨',npc:'Mateo',text:'El museo está en la plaza, al lado del banco.',translation:'The museum is in the square, next to the bank.',question:'Which landmark is next to the museum?',choices:[['El banco.','art',true],['El hospital.','detour',false],['El mercado.','detour',false]]},
  park:{avatar:'🧑🏽‍🎨',npc:'Mateo',text:'Sigue recto y gira a la izquierda.',translation:'Keep going straight and turn left.',question:'After going straight, which way should you turn?',choices:[['A la izquierda.','trees',true],['A la derecha.','detour',false],['Detrás.','detour',false]]},
  cafe:{avatar:'🧑🏽‍🎨',npc:'Mateo',text:'¿La cuenta? Aquí no hay un café. Está cerca del parque.',translation:'The bill? There’s no café here. It’s near the park.',question:'Ask where the park is.',choices:[['¿Dónde está el parque?','park',true],['¿Cuánto cuesta?','detour',false],['Tengo sed.','detour',false]]},
  art:{ending:'A room full of art',text:'You find the museum just in time to see a painting of a red panda. Pip recognizes a cousin.'},
  trees:{ending:'A stroll under the trees',text:'A family of ducks leads you through the park. You didn’t need the map after all.'},
  detour:{ending:'The scenic route',text:'You take a wrong turn and find a little market full of flowers. Not quite the plan, but a lovely surprise.'}
 }}
};
