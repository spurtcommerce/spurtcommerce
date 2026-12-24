import 'reflect-metadata';
import { Get, JsonController, Authorized, QueryParam, Res, Req, Post, Body, Delete, Param, BodyParam } from 'routing-controllers';
import { OrderService } from '../../core/services/OrderService';
import { UpdateOrderChangeStatus } from './requests/UpdateOrderChangeStatus';
import { OrderLogService } from '../../core/services/OrderLogService';
import { OrderProductService } from '../../core/services/OrderProductService';
import { OrderStatusService } from '../../core/services/OrderStatusService';
import { PdfService } from '../../core/services/PdfService';
import { VendorCountryService } from '../../core/services/VendorCountryService';
import { Payment } from '../../core/models/Payment';
import { PaymentItems } from '../../core/models/PaymentItems';
import { VendorPayment } from '../../core/models/VendorPayment';
import { env } from '../../../env';
import { S3Service } from '../../core/services/S3Service';
import { ImageService } from '../../core/services/ImageService';
import { PaymentService } from '../../core/services/PaymentService';
import { PaymentItemsService } from '../../core/services/PaymentItemsService';
import { VendorPaymentService } from '../../core/services/VendorPaymentService';
import { VendorProductService } from '../../core/services/VendorProductService';
import { VendorOrdersService } from '../../core/services/VendorOrderService';
import { VendorService } from '../../core/services/VendorService';
import { VendorGlobalSettingService } from '../../core/services/VendorGlobalSettingService';
import * as fs from 'fs';
import moment = require('moment');
import { OrderProductLogService } from '../../core/services/OrderProductLogService';
import { ProductImageService } from '../../core/services/ProductImageService';
import { VendorOrderLogService } from '../../core/services/VendorOrderLogService';
import { EmailTemplateService } from '../../core/services/EmailTemplateService';
import { MAILService } from '../../../auth/mail.services';
import { AddPaymentRequest } from './requests/AddPaymentRequest';
import { PluginService } from '../../core/services/PluginService';
import { ProductService } from '../../core/services/ProductService';
import { VendorGroupService } from '../../core/services/VendorGroupService';
import { ExportLog } from '../../core/models/ExportLog';
import { ExportLogService } from '../../core/services/ExportLogService';
import { VendorSettingsService } from '../../core/services/VendorSettingsService';
import { CreateOrderRequest } from './requests/CreateOrderRequest';
// import { VendorTaxService } from '../../core/services/VendorTaxService';
import { SkuService } from '../../core/services/SkuService';
import { ProductTirePriceService } from '../../core/services/ProductTirePriceService';
import { ProductSpecialService } from '../../core/services/ProductSpecialService';
import { ProductDiscountService } from '../../core/services/ProductDiscountService';
import { VendorInvoiceService } from '../../core/services/VendorInvoiceService';
import { VendorInvoiceItemService } from '../../core/services/VendorInvoiceItemService';
import { ProductStockAlertService } from '../../core/services/ProductStockAlertService';
import { StockLogService } from '../../core/services/StockLogService';
import { CustomerService } from '../../core/services/CustomerService';
import { OrderTotalService } from '../../core/services/OrderTotalService';
// import { QuoteRequestDetailService } from '../../../../add-ons/RfqAndQuotes/services/QuoteRequestDetailService';
import { OrderFullfillmentStatusService } from '../../core/services/OrderFullfillmentStatusService';
import { Service } from 'typedi';
import { ZoneService } from '../../core/services/zoneService';
import { CurrencyService } from '../../core/services/CurrencyService';
import { AddressService } from '../../core/services/AddressService';
// import archiver from 'archiver';
import { VendorUsersService } from '../../core/services/VendorUsersService';
import { In } from 'typeorm';
import { HookUtil } from '../../../../src/api/core/utils/HookUtil';
@Service()
@JsonController('/order')
export class OrderController {
    constructor(
        private orderService: OrderService,
        private orderLogService: OrderLogService,
        private orderProductService: OrderProductService,
        private pdfService: PdfService,
        private vendorCountryService: VendorCountryService,
        private zoneService: ZoneService,
        private s3Service: S3Service,
        private imageService: ImageService,
        private paymentService: PaymentService,
        private paymentItemsService: PaymentItemsService,
        private vendorPaymentService: VendorPaymentService,
        private vendorProductService: VendorProductService,
        private vendorService: VendorService,
        private vendorOrdersService: VendorOrdersService,
        private vendorGlobalSettingService: VendorGlobalSettingService,
        private orderProductLogService: OrderProductLogService,
        private productImageService: ProductImageService,
        private vendorOrderLogService: VendorOrderLogService,
        private emailTemplateService: EmailTemplateService,
        private pluginService: PluginService,
        private orderStatusService: OrderStatusService,
        private productService: ProductService,
        private vendorGroupService: VendorGroupService,
        private exportLogService: ExportLogService,
        private vendorSettingsService: VendorSettingsService,
        // private vendorTaxService: VendorTaxService,
        private skuService: SkuService,
        private productTirePriceService: ProductTirePriceService,
        private productSpecialService: ProductSpecialService,
        private currencyService: CurrencyService,
        private productDiscountService: ProductDiscountService,
        private vendorOrderService: VendorOrdersService,
        private vendorInvoiceService: VendorInvoiceService,
        private vendorInvoiceItemService: VendorInvoiceItemService,
        private productStockAlertService: ProductStockAlertService,
        private stockLogService: StockLogService,
        private customerService: CustomerService,
        private orderTotalService: OrderTotalService,
        // private quoteRequestDetailService: QuoteRequestDetailService,
        private orderFullfillmentStatusService: OrderFullfillmentStatusService,
        private addressService: AddressService,
        private vendorUsersService: VendorUsersService
        // private userService: UserService
    ) {
    }

    /**
     * @api {get} /api/order List Vendor Orders
     * @apiGroup Vendor Order
     * @apiName VendorOrderList
     *
     * @apiHeader {String} Authorization Bearer Token
     *
     * @apiQuery {Number} [limit] Number of records to return
     * @apiQuery {Number} [offset] Pagination offset
     * @apiQuery {String} [orderId] Filter by order prefix ID
     * @apiQuery {String} [orderDate] Filter by order date
     * @apiQuery {String} [productCount] Filter by number of products
     * @apiQuery {String} [customerName] Filter by customer name
     * @apiQuery {String} [paymentStatus] Filter by payment status
     * @apiQuery {String} [orderStatusId] Filter by order status ID
     * @apiQuery {String} [totalAmount] Filter by order total amount
     * @apiQuery {String} [dateAdded] Filter by order date added
     * @apiQuery {String} [keyword] Keyword search for customer name or order ID
     * @apiQuery {String} [paymentProcess] Filter by payment process status
     * @apiQuery {String} [sortBy] Field to sort by
     * @apiQuery {String} [sortOrder] Sort order ('ASC' or 'DESC')
     * @apiQuery {Number} [count] Return count only if 1
     *
     * @apiSuccessExample {json} Success-Response:
     *     HTTP/1.1 200 OK
     *     {
     *         "status": 1,
     *         "message": "Successfully shown the order list",
     *         "data": [
     *             {
     *                 "orderId": 1,
     *                 "orderPrefixId": "ORD-001",
     *                 "customerName": "John Doe",
     *                 "total": "100.00",
     *                 "orderStatusId": 1,
     *                 "paymentStatus": 1,
     *                 "createdDate": "2024-01-01T00:00:00.000Z"
     *             }
     *         ],
     *         "statusCount": []
     *     }
     *
     * @apiErrorExample {json} Error-Response:
     *     HTTP/1.1 500 Internal Server Error
     *     {
     *         "status": 0,
     *         "message": "Internal Server Error"
     *     }
     *
     * @apiSampleRequest /api/order
     */
    @Get()
    @Authorized(['vendor', 'list-order'])
    public async orderList(
        @QueryParam('limit') limit: number,
        @QueryParam('offset') offset: number,
        @QueryParam('orderId') orderId: string,
        @QueryParam('orderDate') orderDate: string,
        @QueryParam('productCount') productCount: string,
        @QueryParam('customerName') customerName: string,
        @QueryParam('paymentStatus') paymentStatus: string,
        @QueryParam('orderStatusId') orderStatusId: string,
        @QueryParam('totalAmount') totalAmount: string,
        @QueryParam('dateAdded') dateAdded: string,
        @QueryParam('filter') filter: string,
        @QueryParam('keyword') keyword: string,
        @QueryParam('paymentProcess') paymentProcess: string,
        @QueryParam('failedOrder') failedOrder: string | number,
        @QueryParam('sortBy') sortBy: string,
        @QueryParam('sortOrder') sortOrder: string,
        @QueryParam('count') count: number | boolean, @Res() response: any, @Req() request: any): Promise<any> {
        const select = [
            'order.customerId as customerId',
            'order.createdDate as createdDate',
            'order.modifiedDate as modifiedDate',
            'MAX(order.orderId) as orderId',
            'order.total as total',
            'order.shipping_firstname as customerName',
            'order.currencySymbolLeft as currencySymbolLeft',
            'order.currencySymbolRight as currencySymbolRight',
            'order.orderPrefixId as orderPrefixId',
            'order.orderStatusId as orderStatusId',
            'order.shippingFirstname as shippingFirstName',
            'order.shippingCity as shippingCity',
            // 'order.productCount as productCount',
            'order.paymentStatus as paymentStatus',
            'order.paymentProcess as paymentProcess',
            'order.shippingCountry as shippingCountry',
        ];

        const relations = [
            {
                tableName: 'OrderProduct.order',
                aliasName: 'order',
            },
        ];
        const groupBy = [{
            name: 'OrderProduct.orderId',
        }];

        const whereConditions: any = [
            {
                name: 'order.tenantId',
                op: 'and',
                value: request.user.tenantId,
            },
            {
                name: 'order.backOrders',
                op: 'and',
                value: 0,
            },
        ];
        if (paymentProcess !== undefined && paymentProcess !== '') {
            whereConditions.push({
                name: 'order.paymentProcess',
                op: 'and',
                value: Number(paymentProcess),
            });
            if (Number(paymentProcess) === 0) {
                whereConditions.push({
                    name: 'order.paymentStatus',
                    op: 'and',
                    sign: '!=',
                    value: 1,
                });
            }
        }
        if (failedOrder !== undefined && (String(failedOrder) === '1' || String(failedOrder) === 'true')) {
            whereConditions.push(
                {
                    name: 'order.paymentProcess',
                    op: 'and',
                    value: 0,
                },
                {
                    name: 'order.paymentStatus',
                    op: 'and',
                    sign: '!=',
                    value: 1,
                }
            );
        }
        if (paymentStatus !== undefined && paymentStatus !== '') {
            const statuses = String(paymentStatus).split(',').map(s => s.trim()).filter(Boolean);
            if (statuses.length > 1) {
                whereConditions.push({
                    name: 'order.paymentStatus',
                    op: 'IN',
                    value: statuses,
                });
            } else if (statuses.length === 1) {
                whereConditions.push({
                    name: 'order.paymentStatus',
                    op: 'and',
                    value: Number(statuses[0]),
                });
            }
        }
        if (orderStatusId && orderStatusId !== '') {
            whereConditions.push({
                name: 'order.orderStatusId',
                op: 'and',
                value: orderStatusId,
            });
        }

        const searchConditions = [];
        if (keyword?.trim()) {
            searchConditions.push({
                name: ['order.shippingFirstname', 'order.orderPrefixId', 'order.shippingCity', 'order.total'],
                value: keyword.toLowerCase(),
            });
        }

        if (customerName && customerName !== '') {
            searchConditions.push({
                name: ['order.shippingFirstname'],
                value: customerName.toLowerCase(),
            });
        }

        if (orderId && orderId !== '') {
            searchConditions.push({
                name: ['order.orderPrefixId'],
                value: orderId,
            });
        }

        if (customerName && customerName !== '') {
            searchConditions.push({
                name: ['order.shipping_firstname'],
                value: customerName,
            });
        }

        if (orderDate && orderDate !== '') {
            searchConditions.push({
                name: ['order.createdDate'],
                value: orderDate,
            });
        }

        if (totalAmount && totalAmount !== '') {
            whereConditions.push({
                name: ['order.total'],
                op: 'where',
                value: totalAmount,
            });
        }

        // if (orderStatusId && orderStatusId !== '') {
        //     searchConditions.push({
        //         name: ['OrderProduct.orderStatusId'],
        //         value: orderStatusId,
        //     });
        // }
        if (dateAdded) {
            searchConditions.push({
                name: ['OrderProduct.createdDate'],
                value: dateAdded,
            });
        }
        // filter parameter removed: injecting arbitrary SQL strings is not safe
        const sort = [];

        if (sortBy === 'buyerName') {
            sort.push({
                name: 'order.shippingFirstname',
                order: sortOrder ?? 'DESC',
            });
        }
        if (sortBy === 'location') {
            sort.push({
                name: 'order.shippingCity',
                order: sortOrder ?? 'DESC',
            });
        }
        if (sortBy === 'orderId') {
            sort.push({
                name: 'order.orderId',
                order: sortOrder ?? 'DESC',
            });
        }
        if (sortBy === 'total') {
            sort.push({
                name: 'order.total',
                order: sortOrder ?? 'DESC',
            });
        }
        if (sortBy === 'orderDate' || !sortBy || sortBy === 'orderId') {
            sort.push({
                name: 'order.orderId',
                order: sortOrder ?? 'DESC',
            });
        }
        if (count) {
            const orderCount: any = await this.orderProductService.listByQueryBuilder(limit, offset, select, whereConditions, searchConditions, relations, groupBy, sort, false, true);
            const Response: any = {
                status: 1,
                message: 'Successfully got the order count',
                data: orderCount.length,
            };
            return response.status(200).send(Response);
        }
        const orderList: any = await this.orderProductService.listByQueryBuilder(limit, offset, select, whereConditions, searchConditions, relations, groupBy, sort, false, true);
        const orderStatusList = await this.orderStatusService.findAll({
            select: ['orderStatusId', 'name', 'colorCode', 'priority'],
            where: {
                tenantId: request.user.tenantId,
            },
            order: {
                priority: 'ASC',
            },
        });
        const statusWhereConditions = [
            {
                name: 'order.tenantId',
                op: 'and',
                value: request.user.tenantId,
            },
            {
                name: 'order.backOrders',
                op: 'and',
                value: 0,
            },
        ];
        const statusCountRaw = await this.orderProductService.listByQueryBuilder(
            0,
            0,
            [
                'order.orderStatusId as orderStatusId',
                'COUNT(DISTINCT order.orderId) as total',
            ],
            statusWhereConditions,
            [],
            relations,
            [{
                name: 'order.orderStatusId',
            }],
            [],
            false,
            true
        );
        const statusCount = orderStatusList.map(status => {

            const matched = statusCountRaw.find(
                sc => Number(sc.orderStatusId) === Number(status.orderStatusId)
            );

            return {
                orderStatusId: status.orderStatusId,
                name: status.name,
                count: matched ? Number(matched.total) : 0,
            };
        });

        const extraStatusMap = new Map<number, any>();
        const orderStatus = orderList.map(async (value: any) => {
            const statusIdNum = Number(value.orderStatusId);
            let status = orderStatusList.find((statusValue) => Number(statusValue.orderStatusId) === statusIdNum);
            if (!status && statusIdNum) {
                if (!extraStatusMap.has(statusIdNum)) {
                    const fetchedStatus = await this.orderStatusService.findOne({
                        select: ['orderStatusId', 'name', 'colorCode', 'priority'],
                        where: { orderStatusId: statusIdNum },
                    });
                    extraStatusMap.set(statusIdNum, fetchedStatus || null);
                }
                status = extraStatusMap.get(statusIdNum);
            }
            const vendorOrders = await this.vendorOrdersService.findAll({
                where: { orderId: value.orderId },
            });
            const temp: any = value;
            temp.orderStatus = status ? {
                orderStatusId: status.orderStatusId,
                name: status.name,
                priority: status.priority ?? 0,
                colorCode: status.colorCode ?? '',
            } : null;
            temp.productCount = vendorOrders.length;
            temp.vendorOrders = vendorOrders;
            return temp;
        });

        let results = await Promise.all(orderStatus);
        results.sort((a, b) => {
            return (a.orderStatus?.priority || 0) - (b.orderStatus?.priority || 0);
        });

        if (productCount && productCount !== '') {
            const countNum = +productCount;
            results = results.filter(o => o.productCount === countNum);
        }
        const successResponse: any = {
            status: 1,
            message: 'Successfully shown the order list',
            data: results,
            statusCount,
        };
        return response.status(200).send(successResponse);
    }

    /**
     * @api {get} /api/order/order-export-pdf Get Order Detail for PDF Export
     * @apiGroup Vendor Order
     * @apiName VendorOrderExportPdf
     *
     * @apiHeader {String} Authorization Bearer Token
     *
     * @apiQuery {Number} orderId Order ID
     *
     * @apiSuccessExample {json} Success-Response:
     *     HTTP/1.1 200 OK
     *     {
     *         "status": 1,
     *         "message": "Successfully show the Order Detail..!!",
     *         "data": {
     *             "orderId": 1,
     *             "orderPrefixId": "ORD-001",
     *             "total": 100,
     *             "productList": []
     *         }
     *     }
     *
     * @apiErrorExample {json} Invalid-Order:
     *     HTTP/1.1 400 Bad Request
     *     {
     *         "status": 0,
     *         "message": "Invalid Order Id"
     *     }
     *
     * @apiSampleRequest /api/order/order-export-pdf
     */
    @Get('/order-export-pdf')
    @Authorized('vendor')
    public async orderExportPdf(@QueryParam('orderId') orderid: number, @Req() request: any, @Res() response: any): Promise<any> {
        const orderData = await this.orderService.findOrder({
            where: { orderId: orderid }, select: ['orderId', 'orderStatusId', 'customerId', 'telephone', 'invoiceNo', 'paymentStatus', 'invoicePrefix', 'orderPrefixId', 'shippingFirstname', 'shippingLastname', 'shippingCompany', 'shippingAddress1',
                'shippingAddress2', 'shippingCity', 'email', 'shippingZone', 'shippingPostcode', 'shippingCountry', 'shippingAddressFormat',
                'paymentFirstname', 'paymentLastname', 'paymentCompany', 'paymentAddress1', 'paymentAddress2', 'paymentCity',
                'paymentPostcode', 'paymentCountry', 'paymentZone', 'paymentAddressFormat', 'total', 'customerId', 'createdDate', 'currencyCode', 'currencySymbolLeft', 'currencySymbolRight'],
        });
        if (!orderData) {
            const errorResponse: any = {
                status: 0,
                message: 'Invalid Order Id',
            };
            return response.status(400).send(errorResponse);
        }
        orderData.productList = await this.orderProductService.find({ where: { orderId: orderid }, select: ['orderProductId', 'orderId', 'productId', 'name', 'model', 'quantity', 'total', 'productPrice', 'basePrice', 'taxType', 'taxValue', 'discountAmount', 'discountedAmount', 'couponDiscountAmount'] }).then((val) => {
            const productVal = val.map(async (value: any) => {
                const rating = undefined;
                const tempVal: any = value;
                tempVal.taxType = value.taxType;
                tempVal.taxValue = value.taxValue;
                if (value.taxType === 2) {
                    const price = value.discountAmount === '0.00' || value.discountAmount === null ? +value.basePrice : +value.discountedAmount;
                    tempVal.taxValueInAmount = (price * (+value.taxValue / 100)).toFixed(2);
                } else {
                    tempVal.taxValueInAmount = value.taxValue;
                }
                if (rating) {
                    tempVal.rating = rating.rating;
                    tempVal.review = rating.review;
                } else {
                    tempVal.rating = 0;
                    tempVal.review = '';
                }
                return tempVal;
            });
            const results = Promise.all(productVal);
            return results;
        });
        const vendorSettings: any = await this.vendorSettingsService.findOne({ where: { vendorId: request.user.tenantId } });
        const vendorCountryData: any = await this.vendorCountryService.findOne({ where: { id: vendorSettings.countryId }, relations: ['country'] });
        const vendorZoneData: any = await this.zoneService.findOne({ where: { zoneId: vendorSettings.zoneId } });
        orderData.settingDetails = vendorSettings;
        orderData.zoneData = (vendorZoneData) ?? ' ';
        orderData.countryData = (vendorCountryData) ? vendorCountryData?.country : ' ';
        orderData.currencyCode = orderData.currencyCode;
        orderData.symbolLeft = orderData.currencySymbolLeft;
        orderData.symbolRight = orderData.currencySymbolRight;
        const orderStatusData = await this.orderStatusService.findOne({
            where: { orderStatusId: orderData.orderStatusId },
            select: ['name', 'colorCode'],
        });
        if (orderStatusData) {
            orderData.orderStatusName = orderStatusData.name;
            orderData.statusColorCode = orderStatusData.colorCode;
        }
        let image: any;
        try {
            if (env.imageserver === 's3') {
                image = await this.s3Service.imageBase64(vendorSettings.invoiceLogoName, vendorSettings.invoiceLogoPath);
                const error = image?.name || '';
                if (error.toLowerCase() === 'error') {
                    return response.status(400).json({
                        status: 0,
                        message: 'Invalid image in S3 bucket',
                    });
                }
            } else {
                image = await this.imageService.imageBase64(vendorSettings.invoiceLogoPath + vendorSettings.invoiceLogoName);
            }
        } catch (error: any) {
            return response.status(400).send({
                data: vendorSettings.invoiceLogo,
                error: error.message,
            });
        }
        orderData.logo = image;

        const htmlData = await this.pdfService.readHtmlToString('invoice', orderData);
        const pathName = `./Invoice_${orderData.invoicePrefix + orderData.invoiceNo}.pdf`;
        await this.pdfService.htmlToPdf(htmlData, pathName);
        return new Promise((resolve, reject) => {
            response.download(pathName, (err, data) => {
                if (err) {
                    reject(err);
                } else {
                    fs.unlinkSync(pathName);
                    return response.end();
                }
            });
        });
        // const pdfBuffer = await this.pdfService.htmlToPdfBuffer(htmlData);

        // const fileName = `Invoice_${orderData.invoicePrefix + orderData.invoiceNo}.pdf`;
        // const zipFileName = `vendor_invoice_${Date.now()}.zip`;

        // response.setHeader('Content-Type', 'application/zip');
        // response.setHeader(
        //     'Content-Disposition',
        //     `attachment; filename="${zipFileName}"`
        // );
        // response.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');

        // const archive = archiver('zip', { zlib: { level: 9 } });
        // archive.pipe(response);

        // archive.append(pdfBuffer, { name: fileName });

        // await archive.finalize();
    }

    /**
     * @api {post} /api/order/order-change-status Change Vendor Order Status
     * @apiGroup Vendor Order
     * @apiName VendorOrderChangeStatus
     *
     * @apiHeader {String} Authorization Bearer Token
     *
     * @apiBody {Number} orderId Order ID
     * @apiBody {Number} orderStatusId New order status ID
     *
     * @apiSuccessExample {json} Success-Response:
     *     HTTP/1.1 200 OK
     *     {
     *         "status": 1,
     *         "message": "Successfully updated the order status"
     *     }
     *
     * @apiErrorExample {json} Update-Error:
     *     HTTP/1.1 400 Bad Request
     *     {
     *         "status": 0,
     *         "message": "Unable to update order status"
     *     }
     *
     * @apiSampleRequest /api/order/order-change-status
     */
    @Post('/order-change-status')
    @Authorized(['vendor', 'update-order-status'])
    public async orderChangeStatus(@Body({ validate: true }) orderChangeStatus: UpdateOrderChangeStatus, @Req() request: any, @Res() response: any): Promise<any> {
        const updateOrder = await this.updateOrderStatus(orderChangeStatus.orderId, orderChangeStatus.orderStatusId, orderChangeStatus.fullfillmentStatusId, request);
        if (updateOrder.status === 0) {
            return response.status(400).send(updateOrder);
        }
        return response.status(200).send(updateOrder);
    }

    /**
     * @api {get} /api/order/order-excel-list Export Orders Excel
     * @apiGroup Vendor Order
     * @apiName VendorOrderExcelExport
     *
     * @apiHeader {String} Authorization Bearer Token
     *
     * @apiQuery {String} [dateFrom] Filter orders from date (YYYY-MM-DD)
     * @apiQuery {String} [dateTo] Filter orders to date (YYYY-MM-DD)
     * @apiQuery {String} [title] Export report title
     * @apiQuery {String} [orderId] Comma-separated list of order IDs
     * @apiQuery {Number} [failedOrder] Failed orders flag
     *
     * @apiSuccessExample {file} Success-Response:
     *     HTTP/1.1 200 OK
     *     Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
     *
     * @apiErrorExample {json} Error-Response:
     *     HTTP/1.1 500 Internal Server Error
     *     {
     *         "status": 0,
     *         "message": "Failed to generate Excel report"
     *     }
     *
     * @apiSampleRequest /api/order/order-excel-list
     */
    @Get('/order-excel-list')
    @Authorized('vendor')
    public async excelOrderView(@QueryParam('dateFrom') dateFrom: string, @QueryParam('dateTo') dateTo: string, @QueryParam('title') title: string, @QueryParam('orderId') orderId: string, @QueryParam('failedOrder') failedOrder: number | boolean, @Req() request: any, @Res() response: any): Promise<any> {
        const excel = require('exceljs');
        const workbook = new excel.Workbook();
        const worksheet = workbook.addWorksheet('Order Detail Sheet');
        const rows = [];
        // Excel sheet column define
        worksheet.columns = [
            { header: 'Order Id', key: 'orderPrefixId', size: 16, width: 15 },
            { header: 'Customer Name', key: 'shippingFirstname', size: 16, width: 15 },
            { header: 'Email', key: 'email', size: 16, width: 15 },
            { header: 'Mobile Number', key: 'telephone', size: 16, width: 15 },
            { header: 'Total Amount', key: 'total', size: 16, width: 15 },
            { header: 'Created Date', key: 'createdDate', size: 16, width: 15 },
            { header: 'Updated Date', key: 'modifiedDate', size: 16, width: 15 },
        ];
        worksheet.getCell('A1').border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        worksheet.getCell('B1').border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        worksheet.getCell('C1').border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        worksheet.getCell('D1').border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        worksheet.getCell('E1').border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        worksheet.getCell('F1').border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        worksheet.getCell('G1').border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        let totalData;
        // if (!orderId || orderId === '') {
        const select = [
            'COUNT(order.orderId) as NoOfItems',
            'MAX(OrderProduct.orderProductId) as orderProductId',
            'order.createdDate as createdDate',
            'order.email as email',
            'order.telephone as telephone',
            'order.orderPrefixId as orderPrefixId',
            'order.orderId as orderId',
            'order.shippingFirstname as shippingFirstname',
            'order.shippingLastname as shippingLastname',
            'order.total as total',
            'order.currencyCode as currencyCode',
            'order.currencySymbolLeft as currencySymbolLeft',
            'order.currencySymbolRight as currencySymbolRight',
            'MAX(OrderProduct.orderStatusId) as orderStatusId',
            'order.modifiedDate as modifiedDate',
            'MAX(OrderProduct.orderId) as orderId',
            'order.shippingAddress1 as shippingAddress1',
            'order.shippingAddress2 as shippingAddress2',
            'order.shippingCity as shippingCity',
            'order.shippingPostcode as shippingPostcode',
            'order.shippingZone as shippingZone',
        ];
        const relations = [
            {
                tableName: 'OrderProduct.order',
                aliasName: 'order',
            },
        ];
        const groupBy = [{
            name: 'OrderProduct.orderId',
        }];
        const whereConditions = [];

        whereConditions.push({
            name: 'order.tenantId',
            op: 'where',
            value: request.user.tenantId,
        }, {
            name: 'order.backOrders',
            op: 'and',
            value: 0,
        });
        if (orderId && orderId !== '') {
            const orderIds = orderId.split(',');
            whereConditions.push({
                name: 'order.orderId',
                op: 'IN',
                value: orderIds,
            });
        }
        const searchConditions = [];
        const sort = [];
        sort.push({
            name: 'order.createdDate',
            order: 'DESC',
        });
        // DATE RANGE FILTER
        if (dateFrom && dateTo) {
            whereConditions.push({
                name: 'DATE(`order`.`created_date`)',
                op: 'raw',
                sign: '>=',
                value: dateFrom,
            });
            whereConditions.push({
                name: 'DATE(`order`.`created_date`)',
                op: 'raw',
                sign: '<=',
                value: dateTo,
            });
        } else if (dateFrom) {
            whereConditions.push({
                name: 'DATE(`order`.`created_date`)',
                op: 'raw',
                sign: '>=',
                value: dateFrom,
            });
        } else if (dateTo) {
            whereConditions.push({
                name: 'DATE(`order`.`created_date`)',
                op: 'raw',
                sign: '<=',
                value: dateTo,
            });
        }
        const orderList: any = await this.orderProductService.listByQueryBuilder(0, 0, select, whereConditions, searchConditions, relations, groupBy, sort, false, true);
        totalData = orderList.length;
        for (const id of orderList) {
            const right = id.currencySymbolRight;
            const left = id.currencySymbolLeft;
            if (left === null && right === null) {
                rows.push([id.orderPrefixId, id.shippingFirstname + ' ' + id.shippingLastname, id.email, id.telephone, id.total, id.createdDate, id.modifiedDate]);
            } else {
                if (left) {
                    rows.push([id.orderPrefixId, id.shippingFirstname + ' ' + id.shippingLastname, id.email, id.telephone, left + id.total, id.createdDate, id.modifiedDate]);
                } else {
                    rows.push([id.orderPrefixId, id.shippingFirstname + ' ' + id.shippingLastname, id.email, id.telephone, id.total + right, id.createdDate, id.modifiedDate]);
                }
            }
        }
        // } else {
        //     const orderid = orderId?.split(',');
        //     totalData = orderid.length;
        //     for (const id of orderid) {
        //         const dataId = await this.orderService.findOrder({ where: { orderId: id } });
        //         const right = dataId.currencySymbolRight;
        //         const left = dataId.currencySymbolLeft;
        //         if (left === null && right === null) {
        //             rows.push([dataId.orderPrefixId, dataId.shippingFirstname + ' ' + dataId.shippingLastname, dataId.email, dataId.telephone, dataId.total, dataId.createdDate, dataId.modifiedDate]);
        //         } else {
        //             if (left) {
        //                 rows.push([dataId.orderPrefixId, dataId.shippingFirstname + ' ' + dataId.shippingLastname, dataId.email, dataId.telephone, left + dataId.total, dataId.createdDate, dataId.modifiedDate]);
        //             } else {
        //                 rows.push([dataId.orderPrefixId, dataId.shippingFirstname + ' ' + dataId.shippingLastname, dataId.email, dataId.telephone, dataId.total + right, dataId.createdDate, dataId.modifiedDate]);
        //             }
        //         }
        //     }
        // }
        // Add all rows data in sheet
        const recordIdsList = orderList.map((o: any) => o.orderId).join(',');
        worksheet.addRows(rows);
        const fileName = './OrderExcel_' + Date.now() + '.xlsx';
        await workbook.xlsx.writeFile(fileName);
        // Add export log
        const newExportLog = new ExportLog();
        newExportLog.module = 'Manage Orders';
        newExportLog.title = title;
        newExportLog.exportId = await this.exportLogService.generateExportId(request.user.tenantId, 'Manage Orders');
        newExportLog.recordAvailable = totalData;
        newExportLog.tenantId = request.user.tenantId;
        newExportLog.createdBy = request.user.id;
        newExportLog.referenceType = 2;
        newExportLog.recordIds = recordIdsList;
        await this.exportLogService.create(newExportLog);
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
     * @api {get} /api/order/export-log-download/:id Download Order Export From Log
     * @apiGroup Vendor Order
     * @apiName VendorOrderExportLogDownload
     *
     * @apiHeader {String} Authorization Bearer Token
     *
     * @apiParam (Path) {Number} id Export Log ID
     *
     * @apiSuccessExample {file} Success-Response:
     *     HTTP/1.1 200 OK
     *     Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
     *
     * @apiErrorExample {json} Not-Found:
     *     HTTP/1.1 400 Bad Request
     *     {
     *         "status": 0,
     *         "message": "Export log not found or contains no order data"
     *     }
     *
     * @apiSampleRequest /api/order/export-log-download/:id
     */
    @Get('/export-log-download/:id')
    @Authorized('vendor')
    public async downloadOrderExportFromLog(
        @Param('id') exportLogId: number,
        @Req() request: any,
        @Res() response: any
    ): Promise<any> {
        const excel = require('exceljs');
        // tslint:disable-next-line:no-shadowed-variable
        const fs = require('fs');

        const exportLog = await this.exportLogService.findOne({
            where: {
                id: exportLogId,
                tenantId: request.user.tenantId,
                module: 'Manage Orders',
            },
        });

        if (!exportLog || !exportLog.recordIds) {
            return response.status(404).send({
                status: 0,
                message: 'Export log not found or contains no order data',
            });
        }

        const recordIds = exportLog.recordIds.split(',').map((id: string) => +id);
        const workbook = new excel.Workbook();
        const worksheet = workbook.addWorksheet('Order Detail Sheet');
        const rows = [];

        worksheet.columns = [
            { header: 'Order Id', key: 'orderPrefixId', size: 16, width: 15 },
            { header: 'Customer Name', key: 'shippingFirstname', size: 16, width: 15 },
            { header: 'Email', key: 'email', size: 16, width: 15 },
            { header: 'Mobile Number', key: 'telephone', size: 16, width: 15 },
            { header: 'Total Amount', key: 'total', size: 16, width: 15 },
            { header: 'Created Date', key: 'createdDate', size: 16, width: 15 },
            { header: 'Updated Date', key: 'modifiedDate', size: 16, width: 15 },
        ];

        const headers = ['A1', 'B1', 'C1', 'D1', 'E1', 'F1', 'G1'];
        headers.forEach((cell) => {
            worksheet.getCell(cell).border = {
                top: { style: 'thin' },
                left: { style: 'thin' },
                bottom: { style: 'thin' },
                right: { style: 'thin' },
            };
        });

        const select = [
            'COUNT(order.orderId) as NoOfItems',
            'MAX(OrderProduct.orderProductId) as orderProductId',
            'order.createdDate as createdDate',
            'order.email as email',
            'order.telephone as telephone',
            'order.orderPrefixId as orderPrefixId',
            'order.orderId as orderId',
            'order.shippingFirstname as shippingFirstname',
            'order.shippingLastname as shippingLastname',
            'order.total as total',
            'order.currencyCode as currencyCode',
            'order.currencySymbolLeft as currencySymbolLeft',
            'order.currencySymbolRight as currencySymbolRight',
            'MAX(OrderProduct.orderStatusId) as orderStatusId',
            'order.modifiedDate as modifiedDate',
            'MAX(OrderProduct.orderId) as orderId',
            'order.shippingAddress1 as shippingAddress1',
            'order.shippingAddress2 as shippingAddress2',
            'order.shippingCity as shippingCity',
            'order.shippingPostcode as shippingPostcode',
            'order.shippingZone as shippingZone',
        ];

        const relations = [
            { tableName: 'OrderProduct.order', aliasName: 'order' },
        ];

        const groupBy = [{ name: 'OrderProduct.orderId' }];
        const whereConditions = [
            { name: 'order.tenantId', op: 'where', value: request.user.tenantId },
            { name: 'order.backOrders', op: 'and', value: 0 },
            { name: 'order.orderId', op: 'IN', value: recordIds },
        ];

        const searchConditions = [];
        const sort = [{ name: 'order.createdDate', order: 'DESC' }];

        const orderList: any = await this.orderProductService.listByQueryBuilder(
            0,
            0,
            select,
            whereConditions,
            searchConditions,
            relations,
            groupBy,
            sort,
            false,
            true
        );

        if (!orderList.length) {
            return response.status(404).send({
                status: 0,
                message: 'No orders found for this export log',
            });
        }

        for (const order of orderList) {
            const { currencySymbolLeft, currencySymbolRight, total } = order;
            let totalDisplay = total;

            if (currencySymbolLeft) {
                totalDisplay = `${currencySymbolLeft}${total}`;
            } else if (currencySymbolRight) {
                totalDisplay = `${total}${currencySymbolRight}`;
            }

            rows.push([
                order.orderPrefixId,
                `${order.shippingFirstname} ${order.shippingLastname}`,
                order.email,
                order.telephone,
                totalDisplay,
                order.createdDate,
                order.modifiedDate,
            ]);
        }

        worksheet.addRows(rows);

        const fileName = `./OrderExport_${Date.now()}.xlsx`;
        await workbook.xlsx.writeFile(fileName);

        return new Promise((resolve, reject) => {
            response.download(fileName, (err) => {
                fs.unlinkSync(fileName);
                if (err) {
                    reject(err);
                } else {
                    resolve(response.end());
                }
            });
        });
    }

    /**
     * @api {delete} /api/order/delete-order/:id Delete Vendor Order
     * @apiGroup Vendor Order
     * @apiName VendorDeleteOrder
     *
     * @apiHeader {String} Authorization Bearer Token
     *
     * @apiParam (Path) {Number} id Order ID
     *
     * @apiSuccessExample {json} Success-Response:
     *     HTTP/1.1 200 OK
     *     {
     *         "status": 1,
     *         "message": "Order Deleted Successfully"
     *     }
     *
     * @apiErrorExample {json} Invalid-Order:
     *     HTTP/1.1 400 Bad Request
     *     {
     *         "status": 0,
     *         "message": "Invalid order Id"
     *     }
     *
     * @apiSampleRequest /api/order/delete-order/:id
     */
    @Delete('/delete-order/:id')
    @Authorized(['vendor', 'delete-order'])
    public async deleteOrder(@Param('id') orderid: number, @Res() response: any): Promise<any> {
        const orderData = await this.orderService.find({ where: { orderId: orderid } });
        if (orderData.length === 0) {
            const errorResponse: any = {
                status: 0,
                message: 'Invalid order Id',
            };
            return response.status(400).send(errorResponse);
        }
        const deleteOrder = await this.orderService.delete(orderid);
        if (deleteOrder) {
            const successResponse: any = {
                status: 1,
                message: 'Order Deleted Successfully',
            };
            return response.status(200).send(successResponse);
        } else {
            const errorResponse: any = {
                status: 0,
                message: 'Unable to delete the Order',
            };
            return response.status(400).send(errorResponse);
        }
    }

    /**
     * @api {get} /api/order/orderLoglist Get Order Status Log List
     * @apiGroup Vendor Order
     * @apiName VendorOrderLogList
     *
     * @apiHeader {String} Authorization Bearer Token
     *
     * @apiQuery {Number} orderId Order ID
     *
     * @apiSuccessExample {json} Success-Response:
     *     HTTP/1.1 200 OK
     *     {
     *         "status": 1,
     *         "message": "Successfully got the complete order Log list",
     *         "data": [
     *             {
     *                 "orderLogId": 1,
     *                 "orderId": 1,
     *                 "orderStatusId": 1,
     *                 "name": "Order Placed",
     *                 "createdDate": "2024-01-01T00:00:00.000Z"
     *             }
     *         ]
     *     }
     *
     * @apiErrorExample {json} Error-Response:
     *     HTTP/1.1 500 Internal Server Error
     *     {
     *         "status": 0,
     *         "message": "Internal Server Error"
     *     }
     *
     * @apiSampleRequest /api/order/orderLoglist
     */
    @Get('/orderLoglist')
    @Authorized('vendor')
    public async orderLogList(@QueryParam('orderId') orderId: number, @Req() request: any, @Res() response: any): Promise<any> {
        const select = ['orderId', 'orderPrefixId', 'orderStatusId', 'shippingFirstname', 'total', 'createdDate', 'modifiedDate'];
        const search = [
            {
                name: 'orderId',
                op: 'where',
                value: orderId,
            },
        ];
        const whereConditions = [];
        const orderList = await this.orderLogService.list(0, 0, select, search, whereConditions, 0);
        const orderStatuss = await this.orderStatusService.findAll({ select: ['orderStatusId', 'name'], where: { isActive: 1, tenantId: request.user.tenantId }, order: { priority: 'ASC' } });
        const order = orderStatuss.map(async (value: any) => {
            const user = orderList.find(item => item.orderStatusId === value.orderStatusId);
            const temp: any = value;
            if (user === undefined) {
                temp.createdDate = '';
            } else {
                temp.createdDate = user.createdDate;
            }
            return temp;
        });
        const result = await Promise.all(order);
        const successResponse: any = {
            status: 1,
            message: 'Successfully got the complete order Log list',
            data: result,
        };
        return response.status(200).send(successResponse);
    }

    /**
     * @api {post} /api/order/update-payment-status Update Order Payment Status
     * @apiGroup Vendor Order
     * @apiName VendorOrderUpdatePaymentStatus
     *
     * @apiHeader {String} Authorization Bearer Token
     *
     * @apiBody {Number} orderId Order ID
     * @apiBody {Number} paymentStatusId Payment status ID (1: Paid, 2: Pending/Failed)
     *
     * @apiSuccessExample {json} Success-Response:
     *     HTTP/1.1 200 OK
     *     {
     *         "status": 1,
     *         "message": "Successfully updated the Payment Status"
     *     }
     *
     * @apiErrorExample {json} Invalid-Order:
     *     HTTP/1.1 400 Bad Request
     *     {
     *         "status": 0,
     *         "message": "Invalid order Id"
     *     }
     *
     * @apiSampleRequest /api/order/update-payment-status
     */
    @Post('/update-payment-status')
    @Authorized('vendor')
    public async updatePaymentStatus(@BodyParam('orderId') orderId: number, @BodyParam('paymentStatusId') paymentStatusId: number, @Res() response: any): Promise<any> {
        const updateOrder = await this.orderService.findOrder({ where: { orderId } });
        if (!updateOrder) {
            const errorResponse: any = {
                status: 0,
                message: 'Invalid order Id',
            };
            return response.status(400).send(errorResponse);
        }
        updateOrder.paymentStatus = paymentStatusId;
        updateOrder.paymentFlag = paymentStatusId;
        // const plugin = await this.pluginService.findOne({ where: { id: updateOrder.paymentMethod } });
        // updateOrder.paymentType = plugin.pluginName;
        await this.orderService.create(updateOrder);
        // if (paymentStatusId === 1) {
        //     const findPayment = await this.paymentService.findOne({ where: { orderId } });
        //     if (findPayment) {
        //         const errorResponse: any = {
        //             status: 0,
        //             message: 'Payment has been made for this order',
        //         };
        //         return response.status(400).send(errorResponse);
        //     }
        //     const paymentParams = new Payment();
        //     paymentParams.orderId = updateOrder.orderId;
        //     const date = new Date();
        //     paymentParams.paidDate = moment(date).format('YYYY-MM-DD HH:mm:ss');
        //     paymentParams.paymentAmount = updateOrder.total;
        //     const payments = await this.paymentService.create(paymentParams);
        //     let i;
        //     const orderProduct = await this.orderProductService.find({ where: { orderId: updateOrder.orderId }, select: ['orderProductId', 'orderId', 'productId', 'name', 'model', 'quantity', 'total', 'productPrice', 'discountAmount', 'discountedAmount', 'couponDiscountAmount'] });
        //     for (i = 0; i < orderProduct.length; i++) {
        //         const paymentItems = new PaymentItems();
        //         paymentItems.paymentId = payments.paymentId;
        //         paymentItems.orderProductId = orderProduct[i].orderProductId;
        //         paymentItems.totalAmount = orderProduct[i].total;
        //         paymentItems.productName = orderProduct[i].productName;
        //         paymentItems.productQuantity = orderProduct[i].quantity;
        //         paymentItems.productPrice = orderProduct[i].productPrice;
        //         const payItem = await this.paymentItemsService.create(paymentItems);
        //         const vendorProduct = await this.vendorProductService.findOne({ where: { productId: orderProduct[i].productId } });
        //         if (vendorProduct) {
        //             const vendor = await this.vendorService.findOne({ where: { vendorId: vendorProduct.vendorId } });
        //             const vendorGroup = await this.vendorGroupService.findOne({
        //                 where: {
        //                     groupId: vendor.vendorGroupId,
        //                 },
        //             });
        //             const vendorOrders = await this.vendorOrdersService.findOne({ where: { vendorId: vendorProduct.vendorId, orderProductId: orderProduct[i].orderProductId } });
        //             if (vendorOrders) {
        //                 const vendorPayments = new VendorPayment();
        //                 vendorPayments.vendorId = vendorProduct.vendorId;
        //                 vendorPayments.paymentItemId = payItem.paymentItemId;
        //                 vendorPayments.vendorOrderId = vendorOrders.vendorOrderId;
        //                 vendorPayments.amount = orderProduct[i].total;
        //                 if (+vendorProduct.vendorProductCommission > 0) {
        //                     vendorPayments.commissionAmount = vendorPayments.amount * (+vendorProduct.vendorProductCommission / 100);
        //                 } else if (+vendor.commission > 0) {
        //                     vendorPayments.commissionAmount = vendorPayments.amount * (+vendor.commission / 100);
        //                 } else if (vendorGroup  && +vendorGroup.commission > 0) {
        //                     vendorPayments.commissionAmount = vendorPayments.amount * (+vendorGroup.commission / 100);
        //                 } else {
        //                     const defaultCommission = await this.vendorGlobalSettingService.findOne();
        //                     const defCommission = defaultCommission.defaultCommission;
        //                     vendorPayments.commissionAmount = vendorPayments.amount * (+defCommission / 100);
        //                 }
        //                 await this.vendorPaymentService.create(vendorPayments);
        //             }
        //         }
        //     }
        // } else {
        //     const vendorOrder = await this.vendorOrdersService.findOne({ orderId });
        //     if (vendorOrder) {
        //         const vendorPayment = await this.vendorPaymentService.findOne({
        //             vendorOrderId: vendorOrder.vendorOrderId,
        //         });
        //         await this.vendorPaymentService.delete(vendorPayment.vendorPaymentId);
        //     }
        //     const paymentArchive = await this.paymentArchiveService.findOne({
        //         where: {
        //             orderId,
        //         },
        //     });
        //     if (paymentArchive) {
        //         await this.paymentArchiveService.delete({ orderId });
        //     }
        //     await this.paymentService.delete({ orderId });
        // }
        const successResponse: any = {
            status: 1,
            message: 'Successfully updated the Payment Status',
            data: updateOrder,
        };
        return response.status(200).send(successResponse);
    }

    /**
     * @api {get} /api/order/order-product-log-list Get Order Product Fulfillment Log
     * @apiGroup Vendor Order
     * @apiName VendorOrderProductLogList
     *
     * @apiHeader {String} Authorization Bearer Token
     *
     * @apiQuery {Number} orderProductId Order Product ID
     *
     * @apiSuccessExample {json} Success-Response:
     *     HTTP/1.1 200 OK
     *     {
     *         "status": 1,
     *         "message": "Successfully got the complete Order Product Log list",
     *         "data": [
     *             {
     *                 "orderProductLogId": 1,
     *                 "orderProductId": 1,
     *                 "orderStatus": "Processing",
     *                 "createdDate": "2024-01-01T00:00:00.000Z"
     *             }
     *         ]
     *     }
     *
     * @apiErrorExample {json} Error-Response:
     *     HTTP/1.1 500 Internal Server Error
     *     {
     *         "status": 0,
     *         "message": "Internal Server Error"
     *     }
     *
     * @apiSampleRequest /api/order/order-product-log-list
     */
    @Get('/order-product-log-list')
    @Authorized('vendor')
    public async orderProductLogList(@QueryParam('orderProductId') orderProductId: number, @Res() response: any): Promise<any> {
        const select = ['orderProductLogId', 'orderProductId', 'productId', 'orderId', 'name', 'model', 'quantity', 'trace', 'total', 'tax', 'orderStatusId', 'trackingUrl', 'trackingNo', 'isActive', 'createdDate', 'modifiedDate'];
        const relation = [];
        const whereConditions = [
            {
                name: 'orderProductId',
                op: 'where',
                value: orderProductId,
            },
        ];
        const orderProductList = await this.orderProductLogService.list(0, 0, select, relation, whereConditions, 0);
        const orderStatuss = await this.orderStatusService.findAll({ select: ['orderStatusId', 'name'], where: { isActive: 1, parentId: 7 }, order: { priority: 'ASC' } });
        const orderProduct = orderStatuss.map(async (value: any) => {
            const user = orderProductList.find(item => item.orderStatusId === value.orderStatusId);
            const temp: any = value;
            if (user === undefined) {
                temp.createdDate = '';
            } else {
                temp.createdDate = user.createdDate;
            }
            return temp;
        });
        const result = await Promise.all(orderProduct);
        const successResponse: any = {
            status: 1,
            message: 'Successfully got the complete Order Product Log list',
            data: result,
        };
        return response.status(200).send(successResponse);
    }

    /**
     * @api {get} /api/order/:orderId Get Vendor Order Detail
     * @apiGroup Vendor Order
     * @apiName VendorOrderDetail
     *
     * @apiHeader {String} Authorization Bearer Token
     *
     * @apiParam (Path) {Number} orderId Order ID
     *
     * @apiSuccessExample {json} Success-Response:
     *     HTTP/1.1 200 OK
     *     {
     *         "status": 1,
     *         "message": "Successfully shown the order detail",
     *         "data": {
     *             "orderId": 1,
     *             "orderPrefixId": "ORD-001",
     *             "shippingFirstname": "John",
     *             "shippingLastname": "Doe",
     *             "total": "100.00",
     *             "productList": []
     *         }
     *     }
     *
     * @apiErrorExample {json} Invalid-Order:
     *     HTTP/1.1 400 Bad Request
     *     {
     *         "status": 0,
     *         "message": "Invalid Order Id"
     *     }
     *
     * @apiSampleRequest /api/order/:orderId
     */
    @Get('/:orderId')
    @Authorized('vendor')
    public async orderDetail(@Param('orderId') orderid: number, @Req() request: any, @Res() response: any): Promise<any> {
        const orderData = await this.orderService.findOrder({
            where: { orderId: orderid }, select: ['orderId', 'orderStatusId', 'customerId', 'telephone', 'invoiceNo', 'paymentStatus', 'invoicePrefix', 'orderPrefixId', 'shippingFirstname', 'shippingLastname', 'shippingCompany', 'shippingAddress1',
                'shippingAddress2', 'shippingCity', 'email', 'shippingZone', 'shippingPostcode', 'shippingCountry', 'shippingAddressFormat', 'shippingCostOverride',
                'paymentFirstname', 'paymentLastname', 'paymentCompany', 'paymentAddress1', 'paymentAddress2', 'paymentCity', 'customerGstNo',
                'paymentPostcode', 'paymentCountry', 'paymentZone', 'paymentAddressFormat', 'total', 'customerId', 'createdDate', 'currencyCode', 'currencySymbolLeft', 'currencySymbolRight', 'fullfillmentStatusId'],
        });
        if (!orderData) {
            const errorResponse: any = {
                status: 0,
                message: 'Invalid Order Id',
            };
            return response.status(400).send(errorResponse);
        }
        orderData.productList = await this.orderProductService.find({
            where: { orderId: orderid }, select: ['orderProductId', 'orderId', 'productId', 'name', 'model', 'quantity', 'total', 'productPrice', 'trackingUrl', 'trackingNo', 'orderStatusId', 'basePrice', 'taxType', 'taxValue', 'discountAmount', 'discountedAmount', 'couponDiscountAmount', 'orderStatusId',
                'skuName', 'orderProductPrefixId', 'modifiedDate', 'cancelReason', 'cancelReasonDescription', 'cancelRequestStatus', 'cancelRequest', 'priceGroupDetailId', 'fullfillmentStatusId'],
        }).then((val) => {
            const productVal = val.map(async (value: any) => {
                const rating = undefined;
                const productImage = await this.productImageService.findOne({ select: ['image', 'containerName'], where: { productId: value.productId, defaultImage: 1 } });
                const tempVal: any = value;
                tempVal.taxType = value.taxType;
                tempVal.taxValue = value.taxValue;
                if (productImage) {
                    tempVal.image = productImage.image;
                    tempVal.containerName = productImage.containerName;
                }
                // const orderProductStatusData = await this.orderStatusService.findOne({
                //     where: { orderStatusId: value.orderStatusId },
                //     select: ['name', 'colorCode'],
                // });
                // if (orderProductStatusData) {
                //     tempVal.orderStatusName = orderProductStatusData.name;
                //     tempVal.statusColorCode = orderProductStatusData.colorCode;
                // }
                // const orderFullfillmentStatus = await this.orderStatusService.findOne({
                //     where: { orderStatusId: tempVal.fullfillmentStatusId },
                //     select: ['name', 'colorCode'],
                // });
                // tempVal.orderFullfillmentStatusName = orderFullfillmentStatus?.name ?? '';
                // tempVal.orderFullfillmentStatusColorCode = orderFullfillmentStatus?.colorCode ?? '';
                if (value.taxType === 2) {
                    tempVal.taxValueInAmount = (+value.basePrice * (+value.taxValue / 100)).toFixed(2);
                } else {
                    tempVal.taxValueInAmount = +value.taxValue;
                }
                if (rating) {
                    tempVal.rating = rating.rating;
                    tempVal.review = rating.review;
                } else {
                    tempVal.rating = 0;
                    tempVal.review = '';
                }
                return tempVal;
            });
            const results = Promise.all(productVal);
            return results;
        });
        const orderStatusData = await this.orderStatusService.findOne({
            where: { orderStatusId: orderData.orderStatusId },
            select: ['name', 'colorCode'],
        });
        if (orderStatusData) {
            orderData.orderStatusName = orderStatusData.name;
            orderData.statusColorCode = orderStatusData.colorCode;
        }
        const orderFullfillmentStatus = await this.orderStatusService.findOne({
            where: { orderStatusId: orderData.fullfillmentStatusId },
            select: ['name', 'colorCode'],
        });
        orderData.orderFullfillmentStatusName = orderFullfillmentStatus?.name ?? '';
        orderData.orderFullfillmentStatusColorCode = orderFullfillmentStatus?.colorCode ?? '';
        const successResponse: any = {
            status: 1,
            message: 'Successfully shown the order detail',
            data: orderData,
        };
        return response.status(200).send(successResponse);
    }

    /**
     * @api {post} /api/order/create-order Create Vendor Order
     * @apiGroup Vendor Order
     * @apiName VendorCreateOrder
     *
     * @apiHeader {String} Authorization Bearer Token
     *
     * @apiBody {String} shippingFirstName Customer shipping first name
     * @apiBody {String} shippingLastName Customer shipping last name
     * @apiBody {String} shippingAddress1 Customer shipping address line 1
     * @apiBody {String} [shippingAddress2] Customer shipping address line 2
     * @apiBody {String} shippingCity Customer shipping city
     * @apiBody {String} shippingPostCode Customer shipping postal code
     * @apiBody {String} shippingCountry Customer shipping country
     * @apiBody {String} [shippingZone] Customer shipping zone/state
     * @apiBody {String} email Customer email address
     * @apiBody {Number} phoneNumber Customer contact phone number
     * @apiBody {Object[]} productDetails Array of products to order
     *
     * @apiSuccessExample {json} Success-Response:
     *     HTTP/1.1 200 OK
     *     {
     *         "status": 1,
     *         "message": "Order created successfully",
     *         "data": {
     *             "orderId": 1,
     *             "orderPrefixId": "ORD-001"
     *         }
     *     }
     *
     * @apiErrorExample {json} Checkout-Error:
     *     HTTP/1.1 400 Bad Request
     *     {
     *         "status": 0,
     *         "message": "item is Out of stock"
     *     }
     *
     * @apiSampleRequest /api/order/create-order
     */
    @Post('/create-order')
    @Authorized(['vendor', 'create-order'])
    public async createOrder(@Body({ validate: true }) createOrderParam: CreateOrderRequest, @Req() request: any, @Res() response: any): Promise<any> {

        // const logo = await this.settingService.findOne();
        const vendorSetting = await this.vendorSettingsService.findOne({ where: { vendorId: request.user.tenantId } });
        const vendorData = await this.vendorService.findOne({ where: { vendorId: request.user.tenantId } });
        const coupon = {
            couponCode: createOrderParam.couponCode,
            couponData: createOrderParam.couponData,
            couponDiscount: createOrderParam.couponDiscountAmount,
        };
        // Coupon Validation via Dynamic Hook
        if (coupon && coupon.couponCode) {
            const [pluginResponse] = await HookUtil.trigger('order_validate_coupon', { coupon });

            if (pluginResponse === 'error' || pluginResponse?.status === 0) {
                return {
                    status: 0,
                    message: pluginResponse?.message || 'Invalid Coupon',
                };
            }
        }

        const dynamicData: any = {};
        const orderProducts: any = createOrderParam.productDetails;

        if (createOrderParam.orderSource === 'rfq') {
            if (!createOrderParam.quoteRequestId) {
                return response.status(400).send({
                    status: 0,
                    message: 'Invalid quote Request Id.',
                });
            }
            const [rfqResult] = await HookUtil.trigger('rfq_order_pricing', {
                quoteRequestId: createOrderParam.quoteRequestId,
                orderProducts,
            });
            if (rfqResult?.error) {
                return response.status(400).send({
                    status: 0,
                    message: rfqResult.message || 'Invalid quote request.',
                });
            }
        }

        const priceGroupAddonExist = true;
        const customerPriceBySkuAndCustomerId = async (skuId: number, customerId: number) => {
            const [prices] = await HookUtil.trigger('get_customer_price_by_sku', { skuId, customerId });
            return Array.isArray(prices) ? prices : [];
        };
        for (const val of orderProducts) {
            /// for find product price with tax , option price, special, discount and tire price /////
            let price: any;
            let taxType: any;
            let taxValue: any;
            let tirePrice = 0;
            let priceWithTax: any;
            let priceGroupDetailId = 0;
            const productTire: any = await this.productService.findOne({ where: { productId: val.productId } });
            taxType = productTire.taxType;
            taxValue = productTire.taxValue;
            // if (taxType === 2 && taxType) {
            //     const vendorTax = await this.vendorTaxService.findOne({ where: { id: productTire.taxValue }, relations: ['tax'] });
            //     taxValue = (vendorTax.tax) ? vendorTax.tax.taxPercentage : 0;
            // } else if (taxType === 1 && taxType) {
            //     taxValue = productTire.taxValue;
            // }
            const sku: any = await this.skuService.findOne({ where: { skuName: val.skuName } });
            if (sku) {
                if (createOrderParam.orderSource === 'rfq' || createOrderParam.orderSource === 'quote') {
                    tirePrice = val.price;
                } else {
                    const customerPrice = [];
                    if (priceGroupAddonExist) {
                        customerPrice.push(...(await customerPriceBySkuAndCustomerId(sku.id, request.id ?? 0)));
                    }
                    if (customerPrice.length) {
                        const customerPriceSort = customerPrice.sort((a, b) => b.maxQuantity - a.maxQuantity);
                        const priceByQuantity = customerPriceSort.find((custPrice) => val.quantity >= custPrice.maxQuantity);
                        if (priceByQuantity) {
                            tirePrice = priceByQuantity.price;
                            priceGroupDetailId = priceByQuantity.id;
                        }
                    }
                    if (!tirePrice) {
                        const findWithQty = await this.productTirePriceService.findTirePrice(val.productId, sku.id, val.quantity);
                        if (findWithQty) {
                            tirePrice = findWithQty.price;
                        } else {
                            const dateNow = new Date();
                            const todaydate = dateNow.getFullYear() + '-' + (dateNow.getMonth() + 1) + '-' + dateNow.getDate();
                            const productSpecial = await this.productSpecialService.findSpecialPriceWithSku(val.productId, sku.id, todaydate);
                            const productDiscount = await this.productDiscountService.findDiscountPricewithSku(val.productId, sku.id, todaydate);
                            if (productSpecial) {
                                tirePrice = productSpecial.price;
                            } else if (productDiscount) {
                                tirePrice = productDiscount.price;
                            } else {
                                tirePrice = sku.price;
                            }
                        }
                    }
                }
            } else {
                tirePrice = productTire.price;
            }
            if (taxType && taxType === 2) {
                const percentAmt = +tirePrice * (+taxValue / 100);
                priceWithTax = +tirePrice + +percentAmt;
            } else if (taxType && taxType === 1) {
                priceWithTax = +tirePrice + +taxValue;
            } else {
                priceWithTax = +tirePrice;
            }
            price = priceWithTax;
            ///// finding price from backend ends /////
            const obj: any = {};
            obj.skuPrice = sku ? sku.price : productTire.price;
            obj.skuId = sku ? sku.id : productTire.skuId;
            obj.price = price;
            obj.taxType = taxType;
            obj.taxValue = taxValue;
            obj.tirePrice = tirePrice;
            obj.productTire = productTire;
            obj.quantity = val.quantity;
            obj.priceGroupDetailId = priceGroupDetailId;
            dynamicData[val.skuName] = obj;
        }
        for (const val of orderProducts) {
            const product: any = await this.productService.findOne({ where: { productId: val.productId } });
            const sku: any = await this.skuService.findOne({ where: { skuName: val.skuName } });
            if (product.hasStock === 1) {
                if (!(+sku.minQuantityAllowedCart <= +val.quantity)) {
                    return response.status(400).send({
                        status: 0,
                        message: 'Quantity should be greater than min Quantity.',
                    });
                } else if (!(+sku.maxQuantityAllowedCart >= +val.quantity)) {
                    return response.status(400).send({
                        status: 0,
                        message: 'Reached maximum quantity limit',
                    });
                }
                if ((+sku.quantity <= 0)) {
                    return response.status(400).send({
                        status: 0,
                        message: 'item is Out of stock',
                    });
                }
                if (!(+sku.quantity >= +val.quantity)) {
                    return response.status(400).send({
                        status: 0,
                        message: 'Available stock for ' + product.name + ' - ' + val.skuName + 'is' + sku.quantity,
                    });
                }
            }
        }
        const vendorZoneData: any = await this.zoneService.find({ where: { zoneId: In([createOrderParam.shippingZone, createOrderParam.paymentZone]) } });
        const newOrder = {} as any;
        const newOrderTotal = {} as any;
        let orderProduct = [];
        let i;
        let n;
        let totalProductAmount;
        let totalAmount = 0;
        const productDetailData = [];

        const zoneData: any = vendorZoneData.find(val => +val.zoneId === +createOrderParam.paymentZone);
        newOrder.customerId = createOrderParam.customerId;
        newOrder.email = createOrderParam.emailId;
        newOrder.telephone = createOrderParam.phoneNumber;
        newOrder.shippingFirstname = createOrderParam.shippingFirstName;
        newOrder.shippingLastname = createOrderParam.shippingLastName;
        newOrder.shippingAddress1 = createOrderParam.shippingAddress_1;
        newOrder.shippingAddress2 = createOrderParam.shippingAddress_2;
        newOrder.shippingCompany = createOrderParam.shippingCompany;
        newOrder.shippingCity = createOrderParam.shippingCity;
        newOrder.shippingZone = zoneData?.name ?? '';
        newOrder.shippingCountryId = createOrderParam.shippingCountryId;
        const vendorCountry = await this.vendorCountryService.findOne({
            where: {
                id: createOrderParam.shippingCountryId,
            },
            relations: ['country'],
        });
        if (vendorCountry) {
            newOrder.shippingCountry = vendorCountry.country?.name;
        }
        newOrder.shippingPostcode = createOrderParam.shippingPostCode;
        newOrder.shippingAddressFormat = createOrderParam.shippingAddressFormat;
        newOrder.paymentFirstname = createOrderParam.paymentFirstName;
        newOrder.paymentLastname = createOrderParam.paymentLastName;
        newOrder.paymentAddress1 = createOrderParam.paymentAddress_1;
        newOrder.paymentAddress2 = createOrderParam.paymentAddress_2;
        newOrder.paymentMobileNumber = createOrderParam.paymentMobileNumber;
        newOrder.paymentCompany = createOrderParam.paymentCompany;
        const paymentVendorCountry: any = await this.vendorCountryService.findOne({
            where: {
                id: createOrderParam.paymentCountryId,
            },
            relations: ['country'],
        });
        if (paymentVendorCountry) {
            newOrder.paymentCountry = paymentVendorCountry?.country?.name;
        }
        const zone: any = vendorZoneData.find(val => +val.zoneId === +createOrderParam.paymentZone);
        newOrder.paymentCity = createOrderParam.paymentCity;
        newOrder.paymentZone = zone?.name ?? '';
        newOrder.paymentPostcode = createOrderParam.paymentPostCode;
        newOrder.paymentMethod = createOrderParam.paymentMethod;
        newOrder.customerGstNo = createOrderParam.taxNumber;
        newOrder.ip = '';
        newOrder.isActive = 1;

        const configuredStatus = vendorSetting?.orderStatus
            ? await this.orderStatusService.findOne({ where: { orderStatusId: vendorSetting.orderStatus } })
            : undefined;
        const defaultOrderStatus = configuredStatus || await this.orderStatusService.findOne({ where: { statusId: 1, tenantId: request.user.tenantId } });
        newOrder.orderStatusId = defaultOrderStatus?.orderStatusId ?? 1;
        newOrder.invoicePrefix = vendorSetting?.invoicePrefix ?? '';
        const vendorCurrency: any = await this.currencyService.findOne({ where: { currencyId: vendorSetting?.storeCurrencyId } });
        newOrder.currencyCode = vendorCurrency?.code ?? '';
        newOrder.currencyValue = vendorCurrency?.value ?? 0;
        newOrder.currencySymbolLeft = vendorCurrency?.symbolLeft ?? '';
        newOrder.currencySymbolRight = vendorCurrency?.symbolRight ?? '';
        newOrder.paymentAddressFormat = createOrderParam.shippingAddressFormat;
        newOrder.tenantId = request.user.tenantId;
        newOrder.createdDate = moment().format('YYYY-MM-DD HH:mm:ss');
        newOrder.modifiedDate = moment().format('YYYY-MM-DD HH:mm:ss');
        newOrder.mustShipBefore = createOrderParam.mustShipBefore;
        newOrder.poNumber = createOrderParam.poNumber;
        newOrder.notes = createOrderParam.notes;
        newOrder.paymentRuleId = createOrderParam.paymentRuleId;
        newOrder.paymentTermId = createOrderParam.paymentTermId;
        newOrder.createdByType = 'seller';
        newOrder.orderSource = createOrderParam.orderSource;
        newOrder.shippingCostOverride = createOrderParam.shippingCostOverride;
        const orderData: any = await this.orderService.create(newOrder);

        await this.orderLogService.create({ orderLogId: undefined, ...orderData });

        orderProduct = createOrderParam.productDetails;
        let j = 1;
        for (i = 0; i < orderProduct.length; i++) {

            if (createOrderParam.orderSource === 'rfq') {
                orderProduct[i].quantity = dynamicData[orderProduct[i].skuName].quantity;
            }
            ///// finding price from backend ends /////
            const dynamicPrices = dynamicData[orderProduct[i].skuName];
            const productDetails = {} as any;
            productDetails.productId = orderProduct[i].productId;
            const nwDate = new Date();
            const odrDate = nwDate.getFullYear() + ('0' + (nwDate.getMonth() + 1)).slice(-2) + ('0' + nwDate.getDate()).slice(-2);
            productDetails.orderProductPrefixId = (orderData.invoicePrefix || '').concat('-' + odrDate + orderData.orderId) + j;
            productDetails.name = orderProduct[i].name;
            productDetails.orderId = orderData.orderId;
            productDetails.quantity = orderProduct[i].quantity;
            productDetails.productPrice = dynamicPrices.tirePrice;
            productDetails.basePrice = dynamicPrices.skuPrice;
            productDetails.discountAmount = parseFloat(dynamicPrices.skuPrice) - parseFloat(dynamicPrices.tirePrice);
            productDetails.discountedAmount = productDetails.discountAmount !== 0.00 ? dynamicPrices.tirePrice : '0.00';
            productDetails.taxType = dynamicPrices.taxType;
            productDetails.taxValue = dynamicPrices.taxValue;
            productDetails.total = +orderProduct[i].quantity * dynamicPrices.price;
            productDetails.model = dynamicPrices.productTire.name;
            productDetails.skuName = orderProduct[i].skuName ? orderProduct[i].skuName : '';
            productDetails.priceGroupDetailId = dynamicPrices.priceGroupDetailId;
            const orderStatus = await this.orderStatusService.findOne({ where: { statusId: 1, tenantId: request.user.tenantId } });
            productDetails.orderStatusId = orderStatus.orderStatusId;
            productDetails.createdDate = moment().format('YYYY-MM-DD HH:mm:ss');
            productDetails.modifiedDate = moment().format('YYYY-MM-DD HH:mm:ss');
            const productInformation = await this.orderProductService.createData(productDetails);
            await this.orderProductLogService.create(productInformation);

            // -- VEN
            if (request.user.tenantId !== 0) {
                const val: any = await this.vendorProductService.findOne({ where: { productId: orderProduct[i].productId, vendorId: request.user.tenantId } });
                if (val) {
                    const vendororders = {} as any;
                    vendororders.subOrderId = (orderData.invoicePrefix || '').concat('-' + odrDate + orderData.orderId) + request.user.tenantId + j;
                    vendororders.vendorId = request.user.tenantId;
                    vendororders.orderId = orderData.orderId;
                    vendororders.orderProductId = productInformation.orderProductId;
                    vendororders.total = productDetails.total;
                    vendororders.subOrderStatusId = 1;
                    vendororders.commission = 0;
                    // const date = new Date();
                    vendororders.modifiedDate = moment().format('YYYY-MM-DD HH:mm:ss');
                    // Disable Commisison
                    // if (val.vendorProductCommission > 0) {
                    //     vendororders.commission = val.vendorProductCommission;
                    // } else if (vendor.commission > 0) {
                    //     vendororders.commission = vendor.commission;
                    // } else {
                    //     const vendorGroup: any = await this.vendorGroupService.findOne({
                    //         select: ['groupId', 'name', 'description', 'commission'],
                    //         where: {
                    //             groupId: vendor.vendorGroupId,
                    //         },
                    //     });
                    //     const defaultCommission: any = await this.vendorSettingService.findOne();
                    //     const defCommission = defaultCommission.defaultCommission;
                    //     vendororders.commission = (vendorGroup && vendorGroup.commission) ? vendorGroup.commission : defCommission;
                    // }
                    // --
                    vendororders.createdDate = moment().format('YYYY-MM-DD HH:mm:ss');
                    const value = await this.vendorOrderService.create(vendororders);
                    const vendorOrderLog = {} as any;
                    vendorOrderLog.vendorOrderId = value.vendorOrderId;
                    vendorOrderLog.subOrderId = (orderData.invoicePrefix || '').concat('-' + odrDate + orderData.orderId) + request.user.tenantId + j;
                    vendorOrderLog.vendorId = request.user.tenantId;
                    vendorOrderLog.orderId = orderData.orderId;
                    vendorOrderLog.subOrderStatusId = orderStatus.orderStatusId;
                    vendorOrderLog.createdDate = moment().format('YYYY-MM-DD HH:mm:ss');
                    vendorOrderLog.modifiedDate = moment().format('YYYY-MM-DD HH:mm:ss');

                    await this.vendorOrderLogService.create(vendorOrderLog);

                    const getVendorInvoice = await this.vendorInvoiceService.findOne({ where: { vendorId: request.user.tenantId, orderId: orderData.orderId } });
                    if (!getVendorInvoice) {
                        const newVendorInvoice = {} as any;
                        newVendorInvoice.vendorId = request.user.tenantId;
                        newVendorInvoice.invoicePrefix = orderData.invoicePrefix;
                        newVendorInvoice.orderId = orderData.orderId;
                        newVendorInvoice.email = createOrderParam.emailId;
                        newVendorInvoice.total = 0;
                        newVendorInvoice.shippingFirstname = createOrderParam.shippingFirstName;
                        newVendorInvoice.shippingLastname = createOrderParam.shippingLastName;
                        newVendorInvoice.createdDate = moment().format('YYYY-MM-DD HH:mm:ss');
                        newVendorInvoice.modifiedDate = moment().format('YYYY-MM-DD HH:mm:ss');
                        await this.vendorInvoiceService.create(newVendorInvoice);
                    }
                    const vendorInvoiceData: any = await this.vendorInvoiceService.findOne({ where: { vendorId: request.user.tenantId, orderId: orderData.orderId } });
                    vendorInvoiceData.total = vendorInvoiceData.total + +productDetails.total;
                    const stringPad = String(vendorInvoiceData.vendorInvoiceId).padStart(5, '0');
                    vendorInvoiceData.invoiceNo = 'INV'.concat(stringPad);

                    await this.vendorInvoiceService.create(vendorInvoiceData);

                    const newVendorInvoiceItem = {} as any;
                    newVendorInvoiceItem.vendorInvoiceId = vendorInvoiceData.vendorInvoiceId;
                    newVendorInvoiceItem.orderProductId = productInformation.orderProductId;
                    newVendorInvoiceItem.createdDate = moment().format('YYYY-MM-DD HH:mm:ss');
                    newVendorInvoiceItem.modifiedDate = moment().format('YYYY-MM-DD HH:mm:ss');
                    await this.vendorInvoiceItemService.create(newVendorInvoiceItem);
                }
            }

            const productImageData: any = await this.productService.findOne({ where: { productId: productInformation.productId } });
            // for stock management
            if (productImageData.hasStock === 1) {
                const product: any = await this.skuService.findOne({ where: { skuName: productInformation.skuName } });
                product.quantity = +product.quantity - +productInformation.quantity;
                const prod: any = await this.skuService.create(product);
                if (productImageData.isSimplified === 0) {
                    const findSku: any = await this.skuService.findOne({ where: { skuName: productInformation.skuName } });
                    findSku.quantity = +findSku.quantity - +productInformation.quantity;
                    await this.skuService.create(findSku);
                }
                if (+prod.quantity <= +prod.notifyMinQuantity) {
                    const productStockAlert = {} as any;
                    productStockAlert.productId = productInformation.productId;
                    productStockAlert.skuName = productInformation.skuName;
                    productStockAlert.mailFlag = 1;
                    await this.productStockAlertService.create(productStockAlert);
                    // Send email for stock notify
                    const findVendorProduct: any = await this.vendorProductService.findOne({ where: { productId: productInformation.productId }, relations: ['vendor'] });
                    const findProductNotifyTemp: any = await this.emailTemplateService.findOne({ where: { emailTemplateId: 46 } });
                    if (findVendorProduct) {
                        const customer: any = await this.customerService.findOne({ where: { id: findVendorProduct.vendor.customerId } });
                        const vendorMessage = findProductNotifyTemp.content.replace(/{name}/g, customer.firstName + ' ' + customer.lastName).replace(/{productName}/g, productImageData.name);
                        const vendorMailContents: any = {};
                        vendorMailContents.setting = { ...vendorSetting, ...vendorData };
                        vendorMailContents.productDetailData = undefined;
                        vendorMailContents.emailContent = vendorMessage;
                        vendorMailContents.redirectUrl = env.vendorRedirectUrl;
                        // stockNotifyMails.vendorEmailContents = vendorMailContents;
                        // stockNotifyMails.vendorEmail = customer.email;
                        // stockNotifyMails.subject = findProductNotifyTemp.subject;
                        // stockNotifyMails.bcc = false;
                        // stockNotifyMails.isAttachment = false;
                        // stockNotifyMails.attachmentDetails = '';
                    }
                }
                const stockLog = {} as any;
                stockLog.productId = productInformation.productId;
                stockLog.orderId = orderData.orderId;
                stockLog.skuName = productInformation.skuName;
                stockLog.quantity = productInformation.quantity;
                stockLog.createdDate = moment().format('YYYY-MM-DD HH:mm:ss');
                await this.stockLogService.create(stockLog);
            }
            let productImageDetail;
            productImageDetail = await this.productImageService.findOne({ where: { productId: productInformation.productId, defaultImage: 1 } });
            productImageData.productInformationData = productInformation;
            productImageData.productImage = productImageDetail;
            totalProductAmount = await this.orderProductService.find({ where: { productId: orderProduct[i].productId, orderId: orderData.orderId, orderProductId: productInformation.orderProductId } });
            for (n = 0; n < totalProductAmount.length; n++) {
                totalAmount += +totalProductAmount[n].total;
            }
            productDetailData.push(productImageData);
            j++;
        }

        // Coupon Code Plugin
        let couponData: {
            total: any,
            couponCode: string,
            discountAmount: any
        } = { total: 0, couponCode: '', discountAmount: 0 };
        // Dynamic Coupon Apply via Hook
        if (coupon && coupon.couponCode) {
            const [appliedCoupon] = await HookUtil.trigger('order_apply_coupon', { coupon, orderData, dynamicData, totalAmount });
            if (appliedCoupon && appliedCoupon.couponCode && appliedCoupon.couponCode !== 'null') {
                couponData = appliedCoupon;
            }
        }
        // ---

        newOrder.invoiceNo = 'INV00'.concat(orderData.orderId);
        const nowDate = new Date();
        const orderDate = nowDate.getFullYear() + ('0' + (nowDate.getMonth() + 1)).slice(-2) + ('0' + nowDate.getDate()).slice(-2);
        newOrder.orderPrefixId = (vendorSetting?.invoicePrefix || '').concat('-' + orderDate + orderData.orderId);
        newOrderTotal.orderId = orderData.orderId;
        newOrderTotal.createdDate = moment().format('YYYY-MM-DD HH:mm:ss');
        newOrderTotal.modifiedDate = moment().format('YYYY-MM-DD HH:mm:ss');
        if (couponData.discountAmount) {
            newOrder.total = couponData.total + (+createOrderParam.shippingCostOverride);
            newOrder.couponCode = couponData.couponCode;
            newOrder.discountAmount = couponData.discountAmount;
            newOrder.amount = totalAmount;
            newOrderTotal.value = totalAmount - couponData.discountAmount + (+createOrderParam.shippingCostOverride);
        } else {
            newOrder.amount = totalAmount;
            newOrder.total = totalAmount + (+createOrderParam.shippingCostOverride);
            newOrderTotal.value = totalAmount + (+createOrderParam.shippingCostOverride);
        }
        await this.orderService.update(orderData.orderId, newOrder);
        await this.orderTotalService.createOrderTotalData(newOrderTotal);

        // Create entry for customer addresses
        if (createOrderParam.customerId) {
            const toFiniteInt = (val: any, fallback: number = 0): number => {
                const digits = String(val ?? '').replace(/\D/g, '');
                const num = digits ? Number(digits) : Number(val);
                return Number.isFinite(num) ? num : fallback;
            };
            // Billing address
            const existingBilling = await this.addressService.findOne({
                where: {
                    customerId: createOrderParam.customerId,
                    addressType: 1,
                },
            });
            if (!existingBilling && (createOrderParam.paymentFirstName || createOrderParam.paymentAddress_1 || createOrderParam.paymentCity)) {
                const billingAddress: any = {};
                billingAddress.customerId = createOrderParam.customerId;
                billingAddress.countryId = createOrderParam.paymentCountryId ?? null;
                billingAddress.zoneId = toFiniteInt(createOrderParam.paymentZone, 0);
                billingAddress.firstName = createOrderParam.paymentFirstName ?? '';
                billingAddress.lastName = createOrderParam.paymentLastName ?? '';
                billingAddress.company = createOrderParam.paymentCompany ?? '';
                billingAddress.address1 = createOrderParam.paymentAddress_1 ?? '';
                billingAddress.address2 = createOrderParam.paymentAddress_2 ?? '';
                billingAddress.postcode = createOrderParam.paymentPostCode ? String(createOrderParam.paymentPostCode) : '';
                billingAddress.city = createOrderParam.paymentCity ?? '';
                billingAddress.phoneNo = toFiniteInt(createOrderParam.paymentMobileNumber || createOrderParam.phoneNumber, 0);
                billingAddress.addressType = 1;
                billingAddress.isActive = 1;
                billingAddress.isDefault = 0;
                await this.addressService.create(billingAddress);
            }

            // Shipping address
            const existingShipping = await this.addressService.findOne({
                where: {
                    customerId: createOrderParam.customerId,
                    addressType: 0,
                },
            });
            if (!existingShipping && (createOrderParam.shippingFirstName || createOrderParam.shippingAddress_1 || createOrderParam.shippingCity)) {
                const shippingAddress: any = {};
                shippingAddress.customerId = createOrderParam.customerId;
                shippingAddress.countryId = createOrderParam.shippingCountryId ?? null;
                shippingAddress.zoneId = toFiniteInt(createOrderParam.shippingZone, 0);
                shippingAddress.firstName = createOrderParam.shippingFirstName ?? '';
                shippingAddress.lastName = createOrderParam.shippingLastName ?? '';
                shippingAddress.company = createOrderParam.shippingCompany ?? '';
                shippingAddress.address1 = createOrderParam.shippingAddress_1 ?? '';
                shippingAddress.address2 = createOrderParam.shippingAddress_2 ?? '';
                shippingAddress.postcode = createOrderParam.shippingPostCode ? String(createOrderParam.shippingPostCode) : '';
                shippingAddress.city = createOrderParam.shippingCity ?? '';
                shippingAddress.phoneNo = toFiniteInt(createOrderParam.phoneNumber, 0);
                shippingAddress.addressType = 0;
                shippingAddress.isActive = 1;
                shippingAddress.isDefault = 0;
                await this.addressService.create(shippingAddress);
            }
        }

        if (!createOrderParam.paymentRuleId) {
            return {
                status: 0,
                message: 'paymentRuleId is invalid',
            };
        }
        const emailContent: any = await this.emailTemplateService.findOne({ where: { emailTemplateId: 5 } });
        const adminEmailContent: any = await this.emailTemplateService.findOne({ where: { emailTemplateId: 6 } });
        const today = ('0' + nowDate.getDate()).slice(-2) + '.' + ('0' + (nowDate.getMonth() + 1)).slice(-2) + '.' + nowDate.getFullYear();
        const customerFirstName = orderData.shippingFirstname;
        const customerLastName = orderData.shippingLastname;
        const customerName = customerFirstName + ' ' + customerLastName;
        // const adminMessage = adminEmailContent.content.replace('{adminname}', 'Admin').replace('{name}', customerName).replace('{orderId}', orderData.orderId);
        const customerMessage = emailContent.content.replace('{name}', customerName);
        const adminId: any = [];
        // const adminUser: any = await this.userService.findAll({ select: ['username'], where: { userGroupId: 1, deleteFlag: 0 } });
        // for (const user of adminUser) {
        //     const val = user.username;
        //     adminId.push(val);
        // }
        const vendorUser = await this.vendorUsersService.find({
            where: {
                tenantId: request.tenantId,
                deleteFlag: 0,
                vendorUserGroup: {
                    slug: 'admin',
                },
            },
            relations: ['vendorUserGroup'],
        });
        for (const user of vendorUser) {
            const value = user.username;
            adminId.push(value);
        }
        const codVendorMails: any[] = [];
        const vendorInvoice: any[] = await this.vendorInvoiceService.findAll({ where: { orderId: orderData.orderId } });
        if (vendorInvoice.length > 0) {
            for (const vendInvoice of vendorInvoice) {
                const vendorProductDetailData = [];
                const vendor: any = await this.vendorService.findOne({ where: { vendorId: vendInvoice.vendorId } });
                const customer: any = await this.customerService.findOne({ where: { id: vendor.customerId } });
                const vendorMessage = adminEmailContent.content.replace('{adminname}', vendor.companyName).replace('{name}', customerName).replace('{orderId}', orderData.orderId);
                const vendorInvoiceItem: any[] = await this.vendorInvoiceItemService.findAll({ where: { vendorInvoiceId: vendInvoice.vendorInvoiceId } });
                for (const vendInvoiceItem of vendorInvoiceItem) {
                    const vendorProductInformation: any = await this.orderProductService.findOne({ where: { orderProductId: vendInvoiceItem.orderProductId }, select: ['orderProductId', 'orderId', 'productId', 'name', 'model', 'quantity', 'total', 'productPrice', 'basePrice', 'skuName', 'taxValue', 'taxType', 'orderProductPrefixId'] });
                    // const vendorProductInformation = await this.orderProductService.findOne({ where: { orderProductId: vendInvoiceItem.orderProductId }, select: ['orderProductId', 'orderId', 'productId', 'name', 'model', 'quantity', 'total', 'productPrice', 'basePrice', 'varientName', 'skuName', 'taxValue', 'taxType', 'productVarientOptionId', 'orderProductPrefixId'] });
                    const vendorProductImageData: any = await this.productService.findOne({ where: { productId: vendorProductInformation.productId } });
                    let vendorProductImageDetail;
                    vendorProductImageDetail = await this.productImageService.findOne({ where: { productId: vendorProductInformation.productId, defaultImage: 1 } });
                    vendorProductImageData.productInformationData = vendorProductInformation;
                    vendorProductImageData.productImage = vendorProductImageDetail;
                    vendorProductDetailData.push(vendorProductImageData);

                }
                const vendorRedirectUrl = env.vendorRedirectUrl;
                const vendorMailContents: any = {};
                vendorMailContents.setting = { ...vendorSetting, ...vendor };
                vendorMailContents.emailContent = vendorMessage;
                vendorMailContents.redirectUrl = vendorRedirectUrl;
                vendorMailContents.productDetailData = vendorProductDetailData;
                vendorMailContents.today = today;
                vendorMailContents.orderData = orderData;
                // MAILService.sendMail(mailContents, customer.email, adminEmailContent.subject, false, false, '');
                const codVendorMail: any = {};
                codVendorMail.vendorEmailContents = vendorMailContents;
                codVendorMail.vendorEmail = customer.email;
                codVendorMail.subject = adminEmailContent.subject.replace('{orderId}', orderData.orderId);
                codVendorMail.bcc = false;
                codVendorMail.isAttachment = false;
                codVendorMail.attachmentDetails = '';

                codVendorMails.push({ ...codVendorMail });
            }
        }
        if (codVendorMails.length) {
            for (const codVendorMail of codVendorMails) {
                const vendorMail = codVendorMail;
                vendorMail.vendorEmailContents.templateName = 'invoice-order';
                MAILService.sendMail(vendorMail.vendorEmailContents, vendorMail.vendorEmail, vendorMail.subject, vendorMail.bcc, vendorMail.isAttachment, vendorMail.attachmentDetails);
            }
        }
        const storeUrls = await this.vendorSettingsService.getVendorDomainOrDefault(request.tenantId, request.get('referer'));
        const storeMailContents: any = {};
        storeMailContents.setting = { ...vendorSetting, ...vendorData };
        storeMailContents.emailContent = customerMessage;
        storeMailContents.redirectUrl = storeUrls ?? '';
        storeMailContents.productDetailData = productDetailData;
        storeMailContents.today = today;
        storeMailContents.orderData = orderData;
        storeMailContents.templateName = 'invoice-order';
        MAILService.sendMail(storeMailContents, orderData.email, emailContent.subject, false, false, '');
        const order: any = await this.orderService.findOne({ orderId: orderData.orderId });
        const finalOrderStatus = order?.orderStatusId
            ? await this.orderStatusService.findOne({ where: { orderStatusId: order.orderStatusId } })
            : undefined;
        if (order && finalOrderStatus) {
            order.orderStatusName = finalOrderStatus.name;
            order.orderStatusColorCode = finalOrderStatus.colorCode;
        }
        // order.paymentType = vendorPluginData ? vendorPluginData.pluginName : '';
        order.productDetail = await this.orderProductService.find({ where: { orderId: orderData.orderId } }).then((val) => {
            const productImage = val.map(async (value: any) => {
                let image;
                image = await this.productImageService.findOne({ where: { productId: value.productId } });
                const temp: any = value;
                temp.image = image;
                return temp;
            });
            const results = Promise.all(productImage);
            return results;
        });

        if (createOrderParam.shoppingCartId) {
            await HookUtil.trigger('shopping_cart_order', {
                shoppingCartId: createOrderParam.shoppingCartId,
                orderId: order.orderId,
                isOrdered: 1,
            });
        }
        return response.status(200).send({
            status: 1,
            message: 'You have successfully placed order. order details sent to your mail',
            data: { order },
        });
    }

    //  Move failedOrder into mainOrder API
    /**
     * @api {post} /api/order/update-main-order Update FailedOrder into MainOrder API
     * @apiGroup Vendor Order
     * @apiHeader {String} Authorization
     * @apiParam (Request body) {Number} orderId Order Id
     * @apiParam (Request body) {Number} paymentStatus 1->paid 2->unpaid
     * @apiParam (Request body) {Number} paymentMethod
     * @apiParam (Request body) {String{..255}} paymentRefId
     * @apiParam (Request body) {String} [paymentDetail]
     * @apiParamExample {json} Input
     * {
     *   "orderId" : "",
     *   "paymentStatus" : "",
     *   "paymentMethod" : "",
     *   "paymentRefId" : "",
     *   "paymentDetail" : "",
     * }
     * @apiSuccessExample {json} Success
     * HTTP/1.1 200 OK
     * {
     *      "message": "Successfully updated your order.",
     *      "status": "1"
     * }
     * @apiSampleRequest /api/order/update-main-order
     * @apiErrorExample {json} order error
     * HTTP/1.1 500 Internal Server Error
     */
    @Post('/update-main-order')
    // @Authorized(['vendor', 'move-failed-order-to-main-order'])
    public async updationForMainOrder(@Body({ validate: true }) paymentParam: AddPaymentRequest, @Res() response: any): Promise<any> {
        const updateOrder = await this.orderService.findOrder({ where: { orderId: paymentParam.orderId } });
        if (!updateOrder) {
            const errorResponse: any = {
                status: 0,
                message: 'Invalid order Id',
            };
            return response.status(400).send(errorResponse);
        }
        updateOrder.paymentStatus = paymentParam.paymentStatus;
        updateOrder.paymentFlag = paymentParam.paymentStatus;
        const plugin = await this.pluginService.findOne({ where: { id: paymentParam.paymentMethod } });
        updateOrder.paymentMethod = paymentParam.paymentMethod;
        updateOrder.paymentType = plugin.pluginName;
        updateOrder.paymentDetails = paymentParam.paymentRefId;
        updateOrder.paymentProcess = 1;
        await this.orderService.create(updateOrder);
        if (paymentParam.paymentStatus === 1) {
            const paymentParams = new Payment();
            paymentParams.orderId = updateOrder.orderId;
            const date = new Date();
            paymentParams.paidDate = moment(date).format('YYYY-MM-DD HH:mm:ss');
            paymentParams.paymentAmount = updateOrder.total;
            paymentParams.paymentNumber = paymentParam.paymentRefId;
            paymentParams.paymentInformation = paymentParam.paymentDetail;
            const payments = await this.paymentService.create(paymentParams);
            let i;
            const orderProduct = await this.orderProductService.find({ where: { orderId: updateOrder.orderId }, select: ['orderProductId', 'orderId', 'productId', 'name', 'model', 'quantity', 'total', 'productPrice', 'discountAmount', 'discountedAmount', 'couponDiscountAmount'] });
            for (i = 0; i < orderProduct.length; i++) {
                const paymentItems = new PaymentItems();
                paymentItems.paymentId = payments.paymentId;
                paymentItems.orderProductId = orderProduct[i].orderProductId;
                paymentItems.totalAmount = orderProduct[i].total;
                paymentItems.productName = orderProduct[i].productName;
                paymentItems.productQuantity = orderProduct[i].quantity;
                paymentItems.productPrice = orderProduct[i].productPrice;
                const payItem = await this.paymentItemsService.create(paymentItems);
                const vendorProduct = await this.vendorProductService.findOne({ where: { productId: orderProduct[i].productId } });
                if (vendorProduct) {
                    const vendor = await this.vendorService.findOne({ where: { vendorId: vendorProduct.vendorId } });
                    const vendorGroup = await this.vendorGroupService.findOne({ where: { groupId: vendor.vendorGroupId, isActive: 1 } });
                    const vendorOrders = await this.vendorOrdersService.findOne({ where: { vendorId: vendorProduct.vendorId, orderProductId: orderProduct[i].orderProductId } });
                    const vendorPayments = new VendorPayment();
                    vendorPayments.vendorId = vendorProduct.vendorId;
                    vendorPayments.paymentItemId = payItem.paymentItemId;
                    vendorPayments.vendorOrderId = vendorOrders.vendorOrderId;
                    vendorPayments.amount = orderProduct[i].total;
                    if (vendorProduct.vendorProductCommission > 0) {
                        vendorPayments.commissionAmount = vendorPayments.amount * (+vendorProduct.vendorProductCommission / 100);
                    } else if (vendor.commission > 0) {
                        vendorPayments.commissionAmount = vendorPayments.amount * (+vendor.commission / 100);
                    } else if (vendorGroup && +vendorGroup.commission > 0) {
                        vendorPayments.commissionAmount = vendorPayments.amount * (+vendorGroup.commission / 100);
                    } else {
                        const defaultCommission = await this.vendorGlobalSettingService.findOne({ where: { settingId: 1 } });
                        const defCommission = Number(defaultCommission?.defaultCommission) || 0;
                        vendorPayments.commissionAmount = Number(vendorPayments.amount || 0) * (defCommission / 100);
                    }
                    await this.vendorPaymentService.create(vendorPayments);
                }
            }
        }
        const successResponse: any = {
            status: 1,
            message: 'Successfully updated your order',
        };
        return response.status(200).send(successResponse);
    }

    public async updateOrderStatus(orderId: number, orderStatusId: number, fullfillmentStatusId: number, request: any): Promise<any> {
        const orderStatus = await this.orderStatusService.findOne({ where: { orderStatusId } });
        if (orderStatus.isVendor !== 1 || orderStatus.isActive !== 1) {
            const errorResponse: any = {
                status: 0,
                message: 'Access Restricted to change status',
            };
            return errorResponse;
        }
        const order = await this.orderService.findOne({ orderId });
        if (!order) {
            const errorResponse: any = {
                status: 0,
                message: 'Invalid seller Order',
            };
            return errorResponse;
        }
        order.orderStatusId = orderStatusId;
        order.fullfillmentStatusId = fullfillmentStatusId;
        const orderData = await this.orderService.update(order.orderId, order);

        const orderProducts = await this.orderProductService.find({ where: { orderId: order.orderId } });
        if (Array.isArray(orderProducts) && orderProducts.length > 0) {
            for (const item of orderProducts) {
                item.orderStatusId = orderStatusId;
                if (fullfillmentStatusId !== undefined && fullfillmentStatusId !== null) {
                    item.fullfillmentStatusId = fullfillmentStatusId;
                }
                const updatedOrderProduct = await this.orderProductService.update(item.orderProductId, item);
                await this.orderProductLogService.create({ orderProductLogId: undefined, ...updatedOrderProduct });
            }
        }

        const vendorOrdersList = await this.vendorOrderService.findAll({ where: { orderId: order.orderId, vendorId: request.user.tenantId } });
        if (Array.isArray(vendorOrdersList) && vendorOrdersList.length > 0) {
            for (const vendorOrder of vendorOrdersList) {
                vendorOrder.subOrderStatusId = orderStatusId;
                await this.vendorOrderService.update(vendorOrder.vendorOrderId, vendorOrder);
            }
        }

        await this.orderLogService.create({ orderLogId: undefined, ...orderData });

        orderData.name = orderStatus.name;
        if (orderData) {
            const emailContent = await this.emailTemplateService.findOne({ where: { emailTemplateId: 21 } });
            const vendorSetting = await this.vendorSettingsService.findOne({ where: { vendorId: request.user.tenantId } });
            const vendor = await this.vendorService.findOne({ where: { vendorId: request.user.tenantId } });
            const orderFullfillmentStatus = await this.orderFullfillmentStatusService.findOne({ where: { fullfillmentStatusId } });
            const message = emailContent.content.replace('{name}', orderData.shippingFirstname).replace('{title}', '').replace('{status}', `${orderStatus.name} ${orderFullfillmentStatus ? `Fullfillment ${orderFullfillmentStatus.name}` : ''}`).replace('{order}', orderData.orderPrefixId);
            const mailContents: any = {};
            mailContents.setting = { ...vendorSetting, ...vendor };
            mailContents.emailContent = message;
            const redirectUrl = vendorSetting.storeUrl;
            mailContents.redirectUrl = redirectUrl;
            mailContents.productDetailData = '';
            MAILService.sendMail(mailContents, order.email, emailContent.subject, false, false, '');
            const successResponse: any = {
                status: 1,
                message: 'Successfully updated the order status',
                data: orderData,
            };
            return successResponse;
        } else {
            const errorResponse: any = {
                status: 1,
                message: 'unable to update OrderStatus',
            };
            return errorResponse;
        }
    }
}
