import axios from 'axios';
import * as cheerio from 'cheerio';
const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
export class JdihnScraper {
    baseUrl = 'https://jdihn.go.id';
    /**
     * Search laws by keyword
     */
    async searchLaws(keyword) {
        const apiUrl = `${this.baseUrl}/api/search?query=${encodeURIComponent(keyword)}`;
        try {
            const response = await axios.get(apiUrl, {
                headers: { 'User-Agent': USER_AGENT },
                timeout: 10000
            });
            const data = response.data.data || [];
            return data.map((item) => ({
                id: String(item.id),
                judul: item.judul,
                nomor: item.nomor,
                tahun: item.tahun_terbit,
                instansi: item.instansi,
                jenis: item.jenis_peraturan?.name || 'Unknown',
                status: item.jenis_peraturan?.status || 'Active',
                detailUrl: `${this.baseUrl}/pencarian/detail/${item.id}`,
                downloadUrl: item.download || `${this.baseUrl}/pencarian/download?id_dokumen=${item.id_dokumen}&id_anggota=${item.id_anggota}`
            }));
        }
        catch (error) {
            console.error('Error searching JDIHN:', error);
            throw error;
        }
    }
    /**
     * Get detail of a law document
     */
    async getLawDetail(id) {
        const detailUrl = `${this.baseUrl}/pencarian/detail/${id}`;
        console.error(`[Scraper] Fetching detail for ID ${id}...`);
        try {
            const response = await axios.get(detailUrl, {
                headers: { 'User-Agent': USER_AGENT },
                timeout: 5000
            });
            console.error(`[Scraper] Successfully fetched detail from ${this.baseUrl}`);
            const $ = cheerio.load(response.data);
            const judul = $('.page-title-content h2').text().trim() || $('title').text().trim();
            const metadata = {};
            let originalSourceUrl = null;
            // Extract metadata from any table or list found in content
            $('table tr, .list-group-item').each((_, el) => {
                const text = $(el).text().trim();
                if (text.includes(':')) {
                    const [key, ...valParts] = text.split(':');
                    const value = valParts.join(':').trim();
                    if (key && value) {
                        metadata[key.trim()] = value;
                        // Look for original source link
                        if (key.toLowerCase().includes('sumber') || key.toLowerCase().includes('tautan')) {
                            const link = $(el).find('a').attr('href');
                            if (link && link.startsWith('http')) {
                                originalSourceUrl = link;
                            }
                        }
                    }
                }
            });
            // Try to find original source from meta description or other common places
            if (!originalSourceUrl) {
                const sourceMatch = $('meta[name="description"]').attr('content')?.match(/https?:\/\/[^\s]+/);
                if (sourceMatch)
                    originalSourceUrl = sourceMatch[0];
            }
            // Basic info from search results could be passed here, but we re-construct
            return {
                id,
                judul,
                nomor: metadata['Nomor'] || null,
                tahun: metadata['Tahun'] || '',
                instansi: metadata['Instansi'] || '',
                jenis: metadata['Jenis'] || '',
                status: metadata['Status'] || '',
                detailUrl,
                downloadUrl: `${this.baseUrl}/pencarian/download?id_dokumen=${id}`, // Fallback
                originalSourceUrl,
                metadata,
                description: $('meta[name="description"]').attr('content')
            };
        }
        catch (error) {
            console.error('Error fetching JDIHN detail:', error);
            return {
                id,
                judul: 'Mock Indonesia Law Detail (Site Unreachable)',
                nomor: 'N/A',
                tahun: 'N/A',
                instansi: 'N/A',
                jenis: 'N/A',
                status: 'N/A',
                detailUrl,
                downloadUrl: `${this.baseUrl}/pencarian/download?id_dokumen=${id}`,
                originalSourceUrl: null,
                metadata: {},
                description: 'Detail could not be retrieved from the source site.'
            };
        }
    }
}
//# sourceMappingURL=scraper.js.map