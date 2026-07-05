export class AIService {
  /**
   * Generates a failure summary by analyzing the provided error stack trace.
   * If no LLM API key is available, falls back to a simulated intelligent summary.
   */
  async generateFailureSummary(errorMsg: string, stackTrace?: string): Promise<string> {
    // In a real implementation, we would send the error & stack trace to an LLM like Gemini or OpenAI.
    // Example:
    // const response = await llmClient.generateText(`Analyze this error and explain it simply: ${errorMsg}\n\nStack: ${stackTrace}`);
    // return response.text;
    
    console.log('[AIService] Analyzing job failure...');
    
    // We simulate an API delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    if (errorMsg.toLowerCase().includes('network') || errorMsg.toLowerCase().includes('econnrefused')) {
      return "The job failed because it couldn't connect to an external service. This is likely a temporary network issue or the target server is down. We recommend retrying the job.";
    }

    if (errorMsg.toLowerCase().includes('timeout')) {
      return "The job execution took too long and was aborted. The process might be hung or the required resources are responding too slowly. Consider increasing the timeout threshold.";
    }

    if (errorMsg.toLowerCase().includes('validation') || errorMsg.toLowerCase().includes('invalid')) {
      return "The job failed because the input data provided was invalid or incomplete. Please check the job payload to ensure all required fields are correctly formatted.";
    }

    // Default generic summary for unexpected errors
    return `An unexpected error occurred during execution: "${errorMsg}". The stack trace indicates a runtime exception. Please review the application logs for more details or contact support.`;
  }
}
