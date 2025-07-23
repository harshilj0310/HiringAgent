from langchain_openai import ChatOpenAI
from langchain.prompts import PromptTemplate

def generate_jd_from_prompt(prompt: str) -> str:
    model_name = "gpt-4o-mini-2024-07-18"
    temperature = 0.7
    max_tokens = 1024
    llm = ChatOpenAI(model=model_name, temperature=temperature, max_tokens=max_tokens)
    jd_prompt = PromptTemplate(
        input_variables=["prompt"],
        template="""
You are an expert HR and recruiter. Write a clear, detailed, and attractive job description based on the following recruiter prompt. Format it with sections for Role, Responsibilities, Requirements, Company, and Benefits if possible. Use professional language and bullet points where appropriate.

Recruiter prompt: {prompt}

Job Description:
"""
    )
    chain = jd_prompt | llm
    response = chain.invoke({"prompt": prompt})
    return response.content.strip() 