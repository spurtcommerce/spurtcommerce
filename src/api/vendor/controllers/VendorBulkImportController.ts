/*
* Spurtcommerce
* https://www.spurtcommerce.com
* Copyright (c) 2023  Spurtcommerce E-solutions Private Limited
* Author Spurtcommerce E-solutions Private Limited <support@spurtcommerce.com>
* Licensed under the MIT license.
*/

import { JsonController, Post, Req, Res, Body, Authorized, Get, QueryParam, UploadedFile } from 'routing-controllers';
import { ImageService } from '../../core/services/ImageService';
import { BulkImport } from './requests/BulkImportRequest';
import fs = require('fs');
import * as path from 'path';
import { ProductController } from './ProductController';
import { env } from '../../../env';
import { S3Service } from '../../core/services/S3Service';
import { promisify } from 'util';
import moment from 'moment';
import { CategoryService } from '../../core/services/CategoryService';
import { CategoryPathService } from '../../core/services/CategoryPathService';
import { VendorService } from '../../core/services/VendorService';
const unlinkAsync = promisify(fs.unlink);
const rmdirAsync = promisify(fs.rm);
import { Service } from 'typedi';

@Service()
@JsonController('/vendor-import-datas')
export class VendorImportController {
    constructor(
        // private exportLogService: ExportLogService,
        private imageService: ImageService,
        private categoryService: CategoryService,
        private bulkImport: BulkImport,
        private productController: ProductController,
        private s3Service: S3Service,
        private vendorService: VendorService,
        private categoryPathService: CategoryPathService
    ) { }

    /**
     * @api {post} /api/vendor-import-datas Vendor Bulk Product Import
     * @apiGroup Vendor Bulk Import
     * @apiName VendorBulkProductImport
     *
     * @apiHeader {String} Authorization Bearer Token
     *
     * @apiBody {String} buffer Comma-separated byte string representing the Excel file
     *
     * @apiSuccessExample {json} Success-Response:
     *     HTTP/1.1 200 OK
     *     {
     *         "status": 1,
     *         "message": "Products imported successfully"
     *     }
     *
     * @apiErrorExample {json} Import-Error:
     *     HTTP/1.1 400 Bad Request
     *     {
     *         "status": 0,
     *         "message": "Internal Server Error"
     *     }
     *
     * @apiSampleRequest /api/vendor-import-datas
     */
    @Authorized(['vendor', 'custom-import'])
    @Post()
    public async productImport(@Body({ validate: true }) buffer: any, @Res() response: any, @Req() request: any): Promise<any> {
        try {
            const bufferValue = buffer.buffer.split(',').map((value) => parseInt(value, 10));
            const random = Math.floor((Math.random() * 100) + 1);
            const mainFileName = `./import_${random}.xlsx`;
            await this.imageService.writeFile(mainFileName, new Uint8Array(bufferValue));
            const xlsxToJson = await this.imageService.xlsxToJson(mainFileName);
            const urlsFromExcel: any[] = [];

            for (let rowIndex = 0; rowIndex < xlsxToJson.length; rowIndex++) {
                const row = xlsxToJson[rowIndex];
                for (const columnName in row) {
                    if (!Object.prototype.hasOwnProperty.call(row, columnName)) {
                        continue;
                    }
                    const value = row[columnName];
                    if (typeof value === 'string') {

                        const splitUrls = value
                            .split(',')
                            .map(u => u.trim())
                            .filter(u => u.startsWith('http'));

                        if (splitUrls.length > 0) {
                            console.log(
                                `Row ${rowIndex} | Column ${columnName} | URLs =>`,
                                splitUrls
                            );
                        }
                        for (const singleUrl of splitUrls) {
                            urlsFromExcel.push({
                                rowIndex,
                                columnName,
                                url: singleUrl,
                            });
                        }
                    }

                }
            }
            let checkImageUpload: any = false;
            const fileUploadpath: any = [];

            if (urlsFromExcel.length > 0) {

                const vendor = await this.vendorService.findOne({
                    select: ['vendorPrefixId'],
                    where: { vendorId: request.user.tenantId },
                });

                for (const item of urlsFromExcel) {
                    try {

                        const { buffer: imageBuffer, mime, ext } =
                            await this.imageService.urlToBase64(item.url);

                        const fileName = this.imageService.generateRandomImageName(ext);

                      const s3Key = `${vendor.vendorPrefixId}/products/${fileName}`;
                        await this.s3Service.imageUpload(
                            s3Key,
                            imageBuffer,
                            mime,
                            0
                        );
                        const existingImage = xlsxToJson[item.rowIndex][item.columnName];

                        xlsxToJson[item.rowIndex][item.columnName] = existingImage
                        ? `${existingImage},${s3Key}`
                        : s3Key;

                   //     xlsxToJson[item.rowIndex][item.columnName] = s3Key;
                        fileUploadpath.push(s3Key);
                        xlsxToJson[item.rowIndex][`Errors`] = null;
                    } catch (err) {
                        xlsxToJson[item.rowIndex][`Errors`] =
                            `${item.columnName}_IMAGE_UPLOAD_FAILED`;
                        checkImageUpload = true;
                    }
                }
            }
            const forExport = await this.bulkImport.validateAndFormatData(xlsxToJson);
            const excel = require('exceljs');
            const workbook = new excel.Workbook();
            const worksheet = workbook.addWorksheet('Products Sheet');
            const workSheetColumns = [];
            const jsonColumns = Object.keys(forExport.data[0]);
            for (const resultValue of jsonColumns) {
                workSheetColumns.push({ header: resultValue, key: resultValue, size: 16, width: 30 });
            }
            worksheet.columns = workSheetColumns;
            if (forExport.errorStatus || checkImageUpload) {
                forExport.data.forEach((row, rowIndex) => {
                    const rowData = {};
                    workSheetColumns.forEach((header) => {
                        rowData[header.key] = row[header.key];
                    });
                    worksheet.addRow(rowData);
                });

                fs.unlinkSync(path.join(process.cwd(), mainFileName));
                const fileName = './ErrorBulkProduct_' + Date.now() + '.xlsx';
                await workbook.xlsx.writeFile(fileName);
                await this.s3Service.deleteMultipleFile(fileUploadpath);
                return response.status(200).send({ status: 1, fileName });
            }
            fs.unlinkSync(path.join(process.cwd(), mainFileName));
            const authorization = request.headers.authorization;

            const result = await this.productController.bulkProductImport(xlsxToJson, authorization, request.user.tenantId);
            return response.status(200).send({ status: 1, message: result });
        } catch (error) {
            console.error('Error:', error);
            return response.status(400).send({ status: 0, message: 'Internal Server Error' });
        }
    }
    /**
     * @api {get} /api/vendor-import-datas/error-bulk-import Download Bulk Import Error File
     * @apiGroup Vendor Bulk Import
     * @apiName VendorErrorBulkProductImport
     *
     * @apiQuery {String} fileName Name of the error file to download
     *
     * @apiSuccessExample {file} Success-Response:
     *     HTTP/1.1 200 OK
     *     Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
     *
     * @apiErrorExample {json} Error-Response:
     *     HTTP/1.1 500 Internal Server Error
     *     {
     *         "error": "Internal server error"
     *     }
     *
     * @apiSampleRequest /api/vendor-import-datas/error-bulk-import
     */
    @Get('/error-bulk-import')
    public async errorBulkProduct(@QueryParam('fileName') fileName: string, @Res() response: any): Promise<any> {
        return new Promise((resolve, reject) => {
            response.download(fileName, (err, data) => {
                if (err) {
                    reject(err);
                } else {
                    fs.unlinkSync(fileName);
                    return response.end();
                }
            });
        });
    }

    /**
     * @api {post} /api/vendor-import-datas/import-image Bulk Product Image Import
     * @apiGroup Vendor Bulk Import
     * @apiName VendorBulkImageImport
     *
     * @apiHeader {String} Authorization Bearer Token
     *
     * @apiBody {File} file Zip file containing product images
     *
     * @apiSuccessExample {json} Success-Response:
     *     HTTP/1.1 200 OK
     *     {
     *         "status": 1,
     *         "message": "Given images imported successfully"
     *     }
     *
     * @apiErrorExample {json} Upload-Error:
     *     HTTP/1.1 400 Bad Request
     *     {
     *         "status": 0,
     *         "message": "Unable to import given images"
     *     }
     *
     * @apiSampleRequest /api/vendor-import-datas/import-image
     */
    @Authorized(['vendor', 'custom-import'])
    @Post('/import-image')
    public async bulkImageImport(@UploadedFile('file') file: any, @Req() request: any, @Res() response: any): Promise<any> {
        if (!file) {
            return response.status(400).send({ status: 0, message: 'Please upload a zip file' });
        }
        const name = file.originalname;
        const ext = path.extname(name).toLowerCase();
        if (ext !== '.zip') {
            return response.status(400).send({ status: 0, message: 'Only zip files are allowed' });
        }
        const random = Math.floor((Math.random() * 100) + 1);
        const mainFileName = `./images_${random}${ext}`;
        const distPath = path.resolve(`images_${random}`);
        const cleanup = async () => {
            await unlinkAsync(mainFileName).catch((err) => err);
            await rmdirAsync(distPath, { recursive: true }).catch((err) => err);
        };

        const collectFiles = async (dir: string): Promise<string[]> => {
            const entries = await fs.promises.readdir(dir, { withFileTypes: true });
            const results: string[] = [];
            for (const entry of entries) {
                if (entry.name === '__MACOSX' || entry.name.startsWith('.')) {
                    continue;
                }
                const fullPath = path.join(dir, entry.name);
                if (entry.isDirectory()) {
                    results.push(...(await collectFiles(fullPath)));
                } else if (entry.isFile()) {
                    results.push(fullPath);
                }
            }
            return results;
        };

        try {
            await this.imageService.writeFile(mainFileName, file.buffer);
            await this.imageService.extractZip(mainFileName, distPath);
            const imagePaths = await collectFiles(distPath);
            if (!imagePaths.length) {
                await cleanup();
                return response.status(400).send({ status: 0, message: 'No images found in the uploaded zip file' });
            }

            const availableTypes = env.availImageTypes.split(',').map((t) => t.trim().toLowerCase());

            for (const imagePath of imagePaths) {
                const fileType = path.extname(imagePath).slice(1).toLowerCase();
                if (!availableTypes.includes(fileType)) {
                    await cleanup();
                    return response.status(400).send({ status: 0, message: `Only ${env.availImageTypes} types are allowed` });
                }
            }

            const vendor = await this.vendorService.findOne({ where: { vendorId: request.user.tenantId } });
            const folderPrefix = vendor?.vendorPrefixId ? `${vendor.vendorPrefixId}/` : '';

            for (const imagePath of imagePaths) {
                const fileName = path.basename(imagePath);
                const imageType = path.extname(fileName).slice(1).toLowerCase();
                const fileBuffer = await fs.promises.readFile(imagePath);

                if (env.imageserver === 's3') {
                    await this.s3Service.imageUpload(`${folderPrefix}${fileName}`, fileBuffer, imageType);
                } else {
                    await this.imageService.imageUpload(`${folderPrefix}${fileName}`, fileBuffer);
                }
            }

            await cleanup();
            return response.status(200).send({ status: 1, message: 'Given images imported successfully' });
        } catch (err) {
            console.log(err);
            await cleanup();
            return response.status(400).send({ status: 0, message: 'Unable to import given images' });
        }
    }
    /**
     * @api {post} /api/vendor-import-datas/category Vendor Bulk Category Import
     * @apiGroup Vendor Bulk Import
     * @apiName VendorBulkCategoryImport
     *
     * @apiHeader {String} Authorization Bearer Token
     *
     * @apiBody {String} buffer Comma-separated byte string representing Excel file
     *
     * @apiSuccessExample {json} Success-Response:
     *     HTTP/1.1 200 OK
     *     {
     *         "status": 1,
     *         "message": "Categories successfully created"
     *     }
     *
     * @apiErrorExample {json} Error-Response:
     *     HTTP/1.1 500 Internal Server Error
     *     {
     *         "error": "Internal Server Error"
     *     }
     *
     * @apiSampleRequest /api/vendor-import-datas/category
     */
    @Authorized('vendor')
    @Post('/category')
    public async categoryImport(@Body({ validate: true }) buffer: any, @Res() response: any, @Req() request: any): Promise<any> {
        try {
            // const bufferValue = file.buffer;
            const bufferValue = buffer.buffer.split(',').map((value) => parseInt(value, 10));
            const random = Math.floor((Math.random() * 100) + 1);
            const mainFileName = `./category_import_${random}.xlsx`;
            await this.imageService.writeFile(mainFileName, new Uint8Array(bufferValue));
            const xlsxToJson = await this.imageService.xlsxToJson(mainFileName);
            const forExport = await this.bulkImport.categoryValidationAndFormatData(xlsxToJson);

            // Export error files !!
            if (forExport.errorStatus) {
                const excel = require('exceljs');
                const workbook = new excel.Workbook();
                const worksheet = workbook.addWorksheet('Products Sheet');
                const workSheetColumns = [];
                const jsonColumns = Object.keys(forExport.data[0]);
                for (const resultValue of jsonColumns) {
                    workSheetColumns.push({ header: resultValue, key: resultValue, size: 16, width: 30 });
                }
                worksheet.columns = workSheetColumns;
                forExport.data.forEach((row, rowIndex) => {
                    const rowData = {};
                    workSheetColumns.forEach((header) => {
                        rowData[header.key] = row[header.key];
                    });
                    worksheet.addRow(rowData);
                });

                fs.unlinkSync(path.join(process.cwd(), mainFileName));
                // worksheet.addRows(rows);
                const fileName = './ErrorBulkProduct_' + Date.now() + '.xlsx';
                await workbook.xlsx.writeFile(fileName);
                return response.status(200).send({ status: 1, fileName });
            }

            // Create Category
            for (const data of xlsxToJson) {
                const ifCategory = await this.categoryService.findCategory(data?.Category_Name, 0, request.user.tenantId);
                if (!ifCategory) {
                    const newCategory = {} as any;

                    newCategory.name = data?.Category_Name;
                    newCategory.image = data?.Image;
                    newCategory.imagePath = 'category/';
                    newCategory.parentInt = data?.Parent_Category === '' ? 0 : data?.Parent_Category;
                    newCategory.sortOrder = data?.Sort_Order;
                    newCategory.industryId = 0;
                    const metaTagTitle = data?.Category_Slug_Name ? data?.Category_Slug_Name : data?.Category_Name;
                    const slug = metaTagTitle.trim();
                    const slugData = slug.replace(/\s+/g, '-').replace(/[&\/\\@#,+()$~%.'":*?<>{}]/g, '').toLowerCase();
                    newCategory.categorySlug = await this.validate_category_slug(slugData, 0, 0, request.user.tenantId);
                    newCategory.isActive = data?.Status;
                    newCategory.categoryDescription = data?.Category_Description ? this.categoryService.escapeChar(data?.Category_Description) : '';
                    newCategory.createdDate = moment().format('YYYY-MM-DD HH:mm:ss');
                    newCategory.modifiedDate = moment().format('YYYY-MM-DD HH:mm:ss');
                    const categorySave: any = await this.categoryService.create(newCategory);

                    const getAllPath: any = await this.categoryPathService.find({
                        where: { categoryId: data?.Parent_Category === '' ? 0 : data?.Parent_Category },
                        order: { level: 'ASC' },
                    });

                    let level = 0;
                    for (const val of getAllPath) {
                        const CategoryPathLoop = {} as any;
                        CategoryPathLoop.categoryId = categorySave.categoryId;
                        CategoryPathLoop.pathId = val.pathId;
                        CategoryPathLoop.level = level;
                        await this.categoryPathService.create(CategoryPathLoop);
                        level++;
                    }

                    const newCategoryPath = {} as any;
                    newCategoryPath.categoryId = categorySave.categoryId;
                    newCategoryPath.pathId = categorySave.categoryId;
                    newCategoryPath.level = level;
                    await this.categoryPathService.create(newCategoryPath);
                }
            }
            fs.unlinkSync(path.join(process.cwd(), mainFileName));
            return response.status(200).send({ status: 1, message: 'Categories successfully created' });
        } catch (error) {
            console.error('Error:', error);
            return response.status(500).send({ error: 'Internal Server Error', data: error });
        }
    }

    public async validate_category_slug(slug: string, id: number = 0, count: number = 0, tenantId: number): Promise<string> {

        const slugCount = await this.categoryService.checkSlugData(slug, id, count, tenantId);

        if (slugCount) {
            if (!count) {
                count = 1;
            } else {
                count++;
            }
            return await this.validate_category_slug(slug, id, count, tenantId);
        } else {
            if (count > 0) {
                slug = slug + count;
            }
            return slug;
        }
    }
}
