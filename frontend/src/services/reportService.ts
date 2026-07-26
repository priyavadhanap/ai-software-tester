import apiClient from './apiClient';

export const reportService = {
  /**
   * Fetches the generated PDF report for a project and triggers a browser
   * download. Returns the filename that was saved.
   */
  downloadPdfReport: async (projectId: string, projectName?: string): Promise<string> => {
    const response = await apiClient.get(`/reports/${projectId}/pdf`, {
      responseType: 'blob',
    });

    const contentDisposition = response.headers['content-disposition'] as string | undefined;
    let filename = `${(projectName || 'project').replace(/\s+/g, '_')}_security_report.pdf`;
    if (contentDisposition) {
      const match = contentDisposition.match(/filename="?([^"]+)"?/);
      if (match && match[1]) {
        filename = match[1];
      }
    }

    const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);

    return filename;
  },
};
