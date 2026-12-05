"use client";

import { useMemo, useState } from "react";
import {
  Alert,
  Button,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Switch,
  Table,
  Tag,
} from "antd";
import {
  CloudUploadOutlined,
  PlusOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { useLocale, useTranslations } from "next-intl";
import PageHeader from "@/components/common/PageHeader";
import RowActions from "@/components/common/RowActions";
import { CrudFormInit, useCrud } from "@/components/common/useCrud";
import { showActionError } from "@/components/common/actionError";
import { message } from "@/components/common/feedback";
import {
  addUnitsToCompaniesAction,
  createUnitTemplateAction,
  deleteUnitTemplateAction,
  updateUnitTemplateAction,
} from "@/actions/unit-template.actions";

// ============================================================
// قوالب الوحدات
// - شركة جديدة: الأساسية + وحدات نشاطها بس (وباقي وحدات البرنامج بتتشال)
// - «إضافة لشركات»: الوحدات المختارة بتتضاف للشركات المختارة
// ============================================================
export default function UnitTemplatesView({ templates, activities, companies }) {
  const t = useTranslations("UnitTemplates");
  const tAlerts = useTranslations("Alerts");
  const locale = useLocale();
  const nm = (x) => (locale === "ar" ? x.arName : x.enName);
  const actName = new Map(activities.map((a) => [a.id, nm(a)]));
  const [selected, setSelected] = useState([]);
  const [applyOpen, setApplyOpen] = useState(false);

  const crud = useCrud({
    create: createUnitTemplateAction,
    update: updateUnitTemplateAction,
    remove: deleteUnitTemplateAction,
    toForm: (r) => ({
      arName: r.arName,
      enName: r.enName,
      allowDecimals: r.allowDecimals,
      isBase: r.isBase,
      rentPeriod: r.rentPeriod ?? null,
      activityIds: r.activityIds,
      sortOrder: r.sortOrder,
      isActive: r.isActive,
    }),
    toPayload: (v) => ({
      ...v,
      rentPeriod: v.rentPeriod ?? null,
      activityIds: v.isBase ? [] : (v.activityIds ?? []),
    }),
  });
  const req = [
    { required: true, whitespace: true, message: tAlerts("RequiredField") },
  ];

  return (
    <>
      <PageHeader
        title={t("Title")}
        subtitle={t("Subtitle")}
        extra={
          <Space wrap>
            <Button
              icon={<CloudUploadOutlined />}
              onClick={() => setApplyOpen(true)}
              disabled={!templates.length || !companies.length}
            >
              {selected.length
                ? t("AddToCompaniesN", { n: selected.length })
                : t("AddToCompanies")}
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() =>
                crud.openNew({
                  allowDecimals: false,
                  isBase: false,
                  activityIds: [],
                  sortOrder: (templates.at(-1)?.sortOrder ?? 0) + 1,
                  isActive: true,
                })
              }
            >
              {t("New")}
            </Button>
          </Space>
        }
      />
      <Alert type="info" showIcon className="mb-4" title={t("Note")} />

      <Table
        rowKey="id"
        dataSource={templates}
        pagination={false}
        scroll={{ x: 760 }}
        rowSelection={{
          selectedRowKeys: selected,
          onChange: (keys) => setSelected(keys),
        }}
        columns={[
          { title: t("SortOrder"), dataIndex: "sortOrder", width: 80 },
          {
            title: t("Name"),
            render: (_, r) => (
              <>
                <b>{nm(r)}</b>
                {r.rentPeriod && (
                  <Tag style={{ marginInlineStart: 8 }}>
                    {t("RentTag", { p: t(`RentPeriods.${r.rentPeriod}`) })}
                  </Tag>
                )}
              </>
            ),
          },
          {
            title: t("AllowDecimals"),
            dataIndex: "allowDecimals",
            width: 110,
            render: (v) => (v ? <Tag color="green">{t("Yes")}</Tag> : "—"),
          },
          {
            title: t("NewCompanies"),
            render: (_, r) =>
              r.isBase ? (
                <Tag color="green">{t("BaseAll")}</Tag>
              ) : r.activityIds.length ? (
                r.activityIds.map((id) => (
                  <Tag key={id} className="cp-chip">
                    {actName.get(id) ?? id}
                  </Tag>
                ))
              ) : (
                <span className="muted">{t("ManualOnly")}</span>
              ),
          },
          {
            title: t("Status"),
            dataIndex: "isActive",
            width: 100,
            render: (v) =>
              v ? (
                <Tag color="green">{t("Active")}</Tag>
              ) : (
                <Tag>{t("Inactive")}</Tag>
              ),
          },
          {
            title: "",
            width: 90,
            render: (_, r) => (
              <RowActions
                onEdit={() => crud.openEdit(r)}
                onDelete={() => crud.remove(r)}
              />
            ),
          },
        ]}
      />

      <Modal
        open={crud.open}
        title={crud.isEdit ? t("Edit") : t("New")}
        onCancel={crud.close}
        onOk={crud.submit}
        confirmLoading={crud.saving}
        width={680}
        destroyOnHidden
      >
        <Form
          form={crud.form}
          clearOnDestroy
          key={crud.formKey}
          preserve={false}
          initialValues={crud.initialValues}
          layout="vertical"
          autoComplete="off"
          className="cp-compact-form"
        >
          <CrudFormInit />
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="arName" label={t("ArName")} rules={req}>
                <Input autoComplete="off" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="enName" label={t("EnName")} rules={req}>
                <Input dir="ltr" autoComplete="off" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item
                name="sortOrder"
                label={t("SortOrder")}
                tooltip={t("SortOrderHint")}
              >
                <InputNumber min={0} max={999} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item
                name="allowDecimals"
                label={t("AllowDecimals")}
                tooltip={t("AllowDecimalsHint")}
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item
                name="isBase"
                label={t("IsBase")}
                tooltip={t("IsBaseHint")}
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item
                name="isActive"
                label={t("Status")}
                tooltip={t("StatusHint")}
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="rentPeriod"
                label={t("RentPeriod")}
                tooltip={t("RentPeriodHint")}
              >
                <Select
                  allowClear
                  placeholder={t("RentPeriodNone")}
                  options={["hour", "day", "week", "month"].map((v) => ({
                    value: v,
                    label: t(`RentPeriods.${v}`),
                  }))}
                />
              </Form.Item>
            </Col>
            <Form.Item noStyle shouldUpdate={(a, b) => a.isBase !== b.isBase}>
              {({ getFieldValue }) =>
                !getFieldValue("isBase") && (
                  <Col xs={24}>
                    <Form.Item
                      name="activityIds"
                      label={t("Activities")}
                      tooltip={t("ActivitiesHint")}
                    >
                      <Select
                        mode="multiple"
                        allowClear
                        optionFilterProp="label"
                        placeholder={t("ManualOnly")}
                        options={activities.map((a) => ({
                          value: a.id,
                          label: nm(a),
                        }))}
                      />
                    </Form.Item>
                  </Col>
                )
              }
            </Form.Item>
          </Row>
        </Form>
      </Modal>

      {applyOpen && (
        <AddModal
          templates={templates}
          initialUnits={selected}
          companies={companies}
          onClose={() => setApplyOpen(false)}
        />
      )}
    </>
  );
}

// ---------- إضافة وحدات مختارة لشركات مختارة ----------
function AddModal({ templates, initialUnits, companies, onClose }) {
  const t = useTranslations("UnitTemplates");
  const tAlerts = useTranslations("Alerts");
  const locale = useLocale();
  const nm = (x) => (locale === "ar" ? x.arName : x.enName);
  const [unitIds, setUnitIds] = useState(initialUnits);
  const [selected, setSelected] = useState([]);
  const [draft, setDraft] = useState("");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState(null);

  // البحث بالكود أو الاسم أو الرقم
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return companies;
    return companies.filter((c) =>
      [c.code, c.arName, c.enName, String(c.serialNo)].some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(s),
      ),
    );
  }, [companies, q]);

  const run = async () => {
    setBusy(true);
    const res = await addUnitsToCompaniesAction({ unitIds, ids: selected });
    setBusy(false);
    if (!res.success) return showActionError(res, tAlerts);
    const failed = res.data.results.filter((r) => r.error);
    setResults(res.data.results);
    if (failed.length) message.warning(t("AddFailed", { n: failed.length }));
    else {
      const added = res.data.results.reduce((s, r) => s + (r.added ?? 0), 0);
      message.success(
        t("Added", { n: res.data.results.length, units: added }),
      );
      onClose();
    }
  };

  return (
    <Modal
      open
      width={760}
      title={t("AddToCompanies")}
      okText={t("AddRun", { n: selected.length })}
      okButtonProps={{ disabled: !selected.length || !unitIds.length }}
      confirmLoading={busy}
      onCancel={onClose}
      onOk={run}
    >
      <p className="muted">{t("AddHint")}</p>
      <Select
        mode="multiple"
        allowClear
        optionFilterProp="label"
        style={{ width: "100%", marginBottom: 12 }}
        placeholder={t("ChooseUnits")}
        value={unitIds}
        onChange={setUnitIds}
        options={templates.map((u) => ({ value: u.id, label: nm(u) }))}
      />
      {results?.some((r) => r.error) && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12 }}
          title={t("AddFailed", { n: results.filter((r) => r.error).length })}
          description={results
            .filter((r) => r.error)
            .map((r) => (
              <div key={r.id}>
                <bdi className="mono">{r.code}</bdi> — {nm(r)}:{" "}
                {tAlerts(r.error, r.details ?? undefined)}
              </div>
            ))}
        />
      )}
      {/* البحث بيتنفذ بـ Enter أو الزرار */}
      <Input.Search
        allowClear
        autoComplete="off"
        enterButton={<SearchOutlined />}
        placeholder={t("SearchCompany")}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          if (!e.target.value) setQ("");
        }}
        onSearch={(v) => setQ(v)}
        style={{ marginBottom: 12 }}
      />
      <Table
        size="small"
        rowKey="id"
        dataSource={rows}
        pagination={false}
        scroll={{ x: 520, y: 340 }}
        rowSelection={{
          selectedRowKeys: selected,
          preserveSelectedRowKeys: true,
          onChange: (keys) => setSelected(keys),
        }}
        columns={[
          { title: "#", dataIndex: "serialNo", width: 60 },
          {
            title: t("Code"),
            dataIndex: "code",
            width: 110,
            render: (v) => <span className="mono">{v}</span>,
          },
          { title: t("Company"), render: (_, r) => nm(r) },
          {
            title: t("Activity"),
            render: (_, r) => (r.activity ? nm(r.activity) : "—"),
          },
        ]}
      />
    </Modal>
  );
}
