// Keep the most recent exchange visible when the mobile keyboard resizes.
const thread = document.querySelector('#thread');
export function scrollToLatest(){
  thread.scrollTop=thread.scrollHeight;
}
new ResizeObserver(scrollToLatest).observe(thread);

export function bubble(text,kind='incoming'){
  const node=document.createElement('p');
  node.className=kind;
  node.textContent=text;
  thread.append(node);
  scrollToLatest();
  return node;
}

export function suggestions(labels,select){
  const choices=document.querySelector('#choices');
  choices.replaceChildren();
  for(const label of labels){
    const button=document.createElement('button');
    button.textContent=label;
    button.onclick=()=>select(label);
    choices.append(button);
  }
  choices.scrollLeft=0;
  scrollToLatest();
}
