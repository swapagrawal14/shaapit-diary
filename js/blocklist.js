/* Shaapit Diary — editable filter lists.
   Add or remove words freely. All matching is lowercase and ignores repeated
   letters ("chuuutiya" = "chutiya").
   - EXACT: blocked when any word of the name (or the whole name joined) equals it.
     Use this for short words that hide inside real names (e.g. "gand" in Gandhi).
   - CONTAINS: blocked when it appears anywhere inside the name.
   - NOT_NAMES: common chat words that are not names (hi, bro, nice...). */
window.SD_LISTS = {
  EXACT: [
    'mc','bc','bkl','bsdk','mkc','tmkc','chut','gand','gaand','lund','loda','lauda','lavda','lawda','randi','raand','raandi',
    'suar','suwar','kutta','kutte','kutti','kamina','kamine','kamini','harami','tatti','jhatu','jhaatu','jhaant',
    'chinal','hijda','hijra','chakka','saala','sala','saali','kuttiya','ullu','gadha','pagal','bewakoof',
    'ass','arse','dick','cock','cunt','shit','piss','slut','whore','fag','sex','porn','nude','laude','lavde','lawde','boobs','tits','penis',
    'vagina','rape','retard','idiot','stupid','dumb','loser','ugly','hate','kill','die','dead',
    'चूत','लंड','लौड़ा','लोडा','रंडी','कुत्ता','कुत्ते','कुतिया','कमीना','हरामी','गांड','गांडू','साला','साली','चिनाल','हिजड़ा','टट्टी'
  ],
  CONTAINS: [
    'fuck','fuk','motherf','bitch','bastard','asshole','nigg','faggot','dickhead','bullshit','pussy','horny',
    'madarchod','maderchod','madarchot','behenchod','bhenchod','benchod','bhanchod','behanchod','chutiya','chutia','chootiya',
    'chodu','chod','gandu','gaandu','bhosdi','bhosda','bhosad','haramkhor','lodu','jhant',
    'randwa','chhinal','kutiya','kuttiya',
    'मादरचोद','बहनचोद','भेनचोद','भैनचोद','चूतिया','चुतिया','भोसड़','भोसडी','हरामखोर','चोद','गांडू','लौड़'
  ],
  NOT_NAMES: [
    'hi','hii','hiii','hello','helo','hey','heyy','hlo','namaste','namaskar','ok','okay','lol','lmao','bro','bruh','sis','bhai',
    'didi','di','bhaiya','nice','wow','good','bad','yes','no','haan','han','nahi','nhi','na','love','first','op','gg','hmm',
    'thanks','thank','thanku','thankyou','ty','super','awesome','cool','great','what','why','how','who','when','mera','meri',
    'naam','name','my','is','hai','he','hu','hun','hoon','me','main','mai','i','am','the','a','an','and','test','testing',
    'admin','yt','youtube','sub','subscribe','subscribed','like','liked','live','stream','diary','shaapit','shapit','ji',
    'sir','mam','maam','madam','please','plz','pls','write','likho','likh','likhdo','tera','teri','kya','kaise','kaun',
    'ghost','bhoot','scary','darr','dar','creepy','cute','beautiful','music','song','video','channel','here','again',
    'hlw','gm','gn','good morning','good night','kaisa','kaisi','ho','bolo','please write','me too','mine','next',
    'नमस्ते','हाय','हेलो','मेरा','मेरी','नाम','है','भाई','दीदी','जी','हाँ','नहीं','लिखो'
  ]
};
