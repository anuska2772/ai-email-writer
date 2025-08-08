console.log("Email Writer Extension - Content Script Loaded ");

function createAIButton(){

    const container = document.createElement('div');
    container.style.display='flex';
    container.style.alignItems='center';
    container.style.gap='4px';
    container.className='ai-reply-wrapper';

    const dropdown = document.createElement('select');
    dropdown.className = 'ai-tone-selector';
    dropdown.style.height = '28px'; 
    dropdown.style.fontSize = '12px';
    dropdown.style.borderRadius = '4px'; 
    dropdown.style.border = '1px solid #dcdcdc';
    dropdown.style.padding = '0 6px';
    dropdown.style.cursor = 'pointer';
    dropdown.style.backgroundColor = 'white';
    dropdown.style.color = '#202124';

    const tones = ['professional', 'friendly', 'casual'];
    tones.forEach(tone=>{
        const option = document.createElement('option');
        option.value = tone;
        option.textContent=tone.charAt(0).toUpperCase() + tone.slice(1);
        dropdown.appendChild(option);
    });

    const button=document.createElement('div');
    button.className='T-I J-J5-Ji aoO v7 T-I-atl L3';
    button.style.marginRight='8px';
    button.style.padding = '0 12px';
    button.style.fontSize = '13px';
    button.style.height = '28px';
    button.style.lineHeight = '28px';
    button.style.marginRight = '0px';
    button.innerHTML='AI Reply';
    button.setAttribute('role', 'button');
    button.setAttribute('data-tooltip', 'Generate AI Reply');
    // return button;

    container.appendChild(dropdown);
    container.appendChild(button);

    return { container, button, dropdown};

}

function getEmailContent(){
    const selectors=[
        '.h7',
        '.a3s.aiL',
        '.gmail_quote',
        '[role="presentation"]'
    ];
    for(const selector of selectors ){
        const content=document.querySelector(selector);
        if(content){
            return content.innerText.trim() ;
        }
        return '';
    }
}

function findComposeToolbar(){
    const selectors=[
        '.btC',
        '.aDh',
        '[role="toolbar"]',
        '.gU.Up'
    ];
    for(const selector of selectors ){
        const toolbar=document.querySelector(selector);
        if(toolbar){
            return toolbar;
        }
        
    }
    return null;
}
function injectButton(params){
    const existingButton = document.querySelector('.ai-reply-button');
    if(existingButton) existingButton.remove();

    const toolbar= findComposeToolbar();
    if(!toolbar){
        console.log("Toolbar not found");
        return;
    }
    console.log("Toolbar found, creating AI Button");
    const {container, button, dropdown} = createAIButton();
    button.classList.add('ai-reply-button');

    button.addEventListener('click', async()=>{
        try {
            button.innerHTML = 'Generating...';
            button.disabled = true;

            const tone= dropdown.value;
            const emailContent = getEmailContent();
            const response = await fetch('http://localhost:8080/api/email/generate',{
                method:'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    emailContent: emailContent,
                    tone:tone
                })
            });

            if (!response.ok){
                throw new Error('API Request Failed');
            }

            const generatedReply = await response.text();
            const composeBox = document.querySelector('[role="textbox"][g_editable="true"]');

            if(composeBox){
                composeBox.focus();
                document.execCommand('insertText', false, generatedReply);
            }
            else{
                console.error('Compose Box was not found');
            }
        } catch (error) {
            console.error(error);
            alert('Failed to generate reply');
        }finally{
            button.innerHTML = 'AI Reply';
            button.disabled = false;
        }

    });
    toolbar.insertBefore(container, toolbar.firstChild);
}
const observer= new MutationObserver((mutations)=>{

    for(const mutation of mutations){
        const addedNodes = Array.from(mutation.addedNodes);
        const hasComposeElements= addedNodes.some(node =>
            node.nodeType === Node.ELEMENT_NODE &&
            (node.matches('.aDh, .btC, [role="dialog"]') || node.querySelector('.aDh, .btC, [role="dialog"]'))

        );
        
        if (hasComposeElements){
            console.log("Compose Window Detected");
            setTimeout(injectButton, 500);
        }
    }
});

observer.observe(document.body,{
    childList: true,
    subtree: true,
})
